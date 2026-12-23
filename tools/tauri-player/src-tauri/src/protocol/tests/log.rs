use std::env;
use std::io::{self, Write};
use std::process::Command;
use std::sync::LazyLock;
use std::sync::mpsc::{Receiver, Sender, channel};

use tracing::Dispatch;
use tracing::level_filters::LevelFilter;
use tracing_subscriber::EnvFilter;
use tracing_subscriber::util::SubscriberInitExt;

use super::*;
use crate::logging;

// Checks what the app's own log writes to stderr, with this RUST_LOG. The process has one such log,
// so the test starts itself once more and has it there.
fn assert_log(rust_log: Option<&str>, test: &str, send_requests: impl FnOnce(), lines: &[String]) {
    const SECOND_RUN: &str = "TAURI_PLAYER_LOG_TEST";
    if env::var_os(SECOND_RUN).is_some() {
        let log_guard = logging::start();
        assert_eq!(log_guard.is_some(), cfg!(debug_assertions));
        return send_requests();
    }
    let output = Command::new(env::current_exe().unwrap())
        .args(["--exact", "--nocapture"])
        .arg(format!("protocol::tests::log::{test}"))
        .env(SECOND_RUN, "1")
        .env_remove("RUST_LOG")
        .envs(rust_log.map(|value| ("RUST_LOG", value)))
        .output()
        .unwrap();
    assert!(output.status.success(), "{output:?}");
    // A name that no test has would run none, and that is a success too.
    let report = String::from_utf8_lossy(&output.stdout);
    assert!(report.contains("running 1 test\n"), "{test}: {report}");
    let lines = if cfg!(debug_assertions) { lines } else { &[] };
    let expected: String = lines.iter().map(|line| format!("{line}\n")).collect();
    assert_eq!(String::from_utf8(output.stderr).unwrap(), expected);
}

#[test]
fn a_debug_build_writes_one_line_for_each_request() {
    let requests = [
        ("GET", "/v1/app?a=1", 200),
        ("GET", "/v1/stories", 200),
        ("GET", "/v1/stories/sample.youstory", 200),
        ("GET", "/v1/stories/sample.youstory/manifest.json", 200),
        ("GET", "/v1/stories/sample%2Eyoustory/blob/%35a", 404),
        ("GET", "/v1/stories/sample.youstory/blob/0123456789", 404),
        ("GET", "/nothing/here", 404),
        ("HEAD", "/v1/stories", 405),
        ("HEAD", "/v1/stories/sample.youstory/blob/5a", 405),
    ];
    let send_requests = || {
        let app = sample_app();
        for (method, path, _) in requests {
            send(&app, method.parse().unwrap(), path, None);
        }
    };
    let lines = requests.map(|(method, path, status)| {
        let path = path.trim_end_matches("?a=1");
        format!("DEBUG {method} {path} {status}")
    });
    let test = "a_debug_build_writes_one_line_for_each_request";
    assert_log(None, test, send_requests, &lines);
}

// The sample story with other hashes and names, and its last piece moved one byte past the end.
fn story_for_the_log() -> Youstory {
    let mut story = sample_story();
    story.pieces.get_mut("1a").unwrap().range.offset += 1;
    for (hash, new_hash, name) in [
        ("15", "cabcdfd80123", "story.json"),
        ("5a", "25d9ad6f0123", "media/video/s001.mp4"),
        ("11", "ééééééééé", "é b\r\nGET /\u{1b}[2J.mp4"),
    ] {
        let mut piece = story.pieces.remove(hash).unwrap();
        piece.name = name.into();
        story.pieces.insert(new_hash.into(), piece);
    }
    story
}

#[test]
fn the_line_of_a_found_piece_has_a_short_hash_and_its_name() {
    let (json, video) = ("cabcdfd80123", "25d9ad6f0123");
    let requests = [
        (json, None, "cabcdfd8 200 story.json"),
        (video, None, "25d9ad6f 200 media/video/s001.mp4"),
        (
            video,
            Some("bytes=0-1"),
            "25d9ad6f 206 media/video/s001.mp4 bytes 0-1",
        ),
        (
            video,
            Some("bytes=16-"),
            "25d9ad6f 416 media/video/s001.mp4",
        ),
        ("1a", None, "1a 400 media/video/large.mp4"),
        ("1a", Some("bytes=-4"), "1a 500 media/video/large.mp4"),
        ("ééééééééé", None, r"éééééééé 200 é b\r\nGET /\u{1b}[2J.mp4"),
    ];
    let send_requests = || {
        let app = app(StoryFile::already_open(story_for_the_log()));
        for (hash, range, _) in requests {
            get_in_story(&app, &format!("/blob/{hash}"), range);
        }
        // A later part has no line, unless RUST_LOG asks for it.
        get_in_story(&app, &format!("/blob/{video}"), Some("bytes=8-"));
    };
    let lines = requests.map(|(_, _, line)| format!("DEBUG GET {STORY}/blob/{line}"));
    let test = "the_line_of_a_found_piece_has_a_short_hash_and_its_name";
    assert_log(None, test, send_requests, &lines);
}

#[test]
fn rust_log_chooses_the_levels_of_the_app() {
    let send_requests = || {
        get_in_story(&sample_app(), "/blob/5a", Some("bytes=8-"));
    };
    let line = format!("TRACE GET {STORY}/blob/5a 206 media/video/small.mp4 bytes 8-15");
    let test = "rust_log_chooses_the_levels_of_the_app";
    assert_log(Some("trace"), test, send_requests, &[line]);
}

// Accepts no line while the other end of the gate exists, then hands every line on.
struct GatedOutput {
    gate: Receiver<()>,
    lines: Sender<String>,
}

impl Write for GatedOutput {
    fn write(&mut self, line: &[u8]) -> io::Result<usize> {
        // Nothing is ever sent through the gate, so this waits until its other end is dropped.
        let _ = self.gate.recv();
        let _ = self.lines.send(String::from_utf8(line.into()).unwrap());
        Ok(line.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

// The lines that this thread's requests give. The output accepts none before all are answered.
fn log_of(filter: &str, send_requests: impl FnOnce()) -> Vec<String> {
    // While there is only one subscriber, the thread that comes first to an event decides for all
    // threads whether it is wanted. The other tests have none and would say no, so there is always
    // this second one.
    static WANTS_NOTHING: LazyLock<Dispatch> = LazyLock::new(|| {
        let subscriber = tracing_subscriber::fmt().with_max_level(LevelFilter::OFF);
        Dispatch::new(subscriber.finish())
    });
    LazyLock::force(&WANTS_NOTHING);
    let (closed_gate, gate) = channel();
    let (lines, written) = channel();
    let output = GatedOutput { gate, lines };
    let (subscriber, log_guard) = logging::subscriber(output, EnvFilter::new(filter));
    let this_thread_logs = subscriber.set_default();
    send_requests();
    drop(this_thread_logs);
    drop(closed_gate);
    // The writing thread ends after the last line and drops the output, which ends the lines here.
    drop(log_guard);
    written.iter().collect()
}

#[test]
fn a_later_part_is_only_logged_at_trace() {
    let video = "25d9ad6f0123";
    let requests = [
        (
            video,
            Some("bytes=0-1"),
            "DEBUG",
            "25d9ad6f 206 media/video/s001.mp4 bytes 0-1",
        ),
        (
            video,
            Some("bytes=8-"),
            "TRACE",
            "25d9ad6f 206 media/video/s001.mp4 bytes 8-15",
        ),
        (
            video,
            Some("bytes=1-1"),
            "TRACE",
            "25d9ad6f 206 media/video/s001.mp4 bytes 1-1",
        ),
        (
            video,
            Some("bytes=16-"),
            "DEBUG",
            "25d9ad6f 416 media/video/s001.mp4",
        ),
        (
            "1a",
            Some("bytes=-4"),
            "DEBUG",
            "1a 500 media/video/large.mp4",
        ),
        ("unknown", Some("bytes=8-"), "DEBUG", "unknown 404"),
        (
            video,
            Some("bytes=0-"),
            "DEBUG",
            "25d9ad6f 206 media/video/s001.mp4 bytes 0-15",
        ),
    ];
    let send_requests = || {
        let app = app(StoryFile::already_open(story_for_the_log()));
        for (hash, range, _, _) in requests {
            get_in_story(&app, &format!("/blob/{hash}"), range);
        }
    };
    let lines_of = |levels: &[&str]| -> Vec<_> {
        let lines = requests
            .iter()
            .filter(|(_, _, level, _)| levels.contains(level));
        lines
            .map(|(_, _, level, line)| format!("{level} GET {STORY}/blob/{line}\n"))
            .filter(|_| cfg!(debug_assertions))
            .collect()
    };
    assert_eq!(log_of("debug", send_requests), lines_of(&["DEBUG"]));
    assert_eq!(
        log_of("trace", send_requests),
        lines_of(&["DEBUG", "TRACE"])
    );
}

#[test]
fn requests_are_answered_while_the_log_accepts_no_line() {
    let app = sample_app();
    let paths: Vec<_> = (0..1000).map(|number| format!("/{number}")).collect();
    let log = log_of("trace", || {
        for path in &paths {
            assert_fails(&get(&app, path, None), 404, NOTHING);
        }
    });
    // Far fewer than the library's queue holds, so it drops none.
    let lines = paths.iter().filter(|_| cfg!(debug_assertions));
    let lines: Vec<_> = lines
        .map(|path| format!("DEBUG GET {path} 404\n"))
        .collect();
    assert_eq!(log, lines);
}
