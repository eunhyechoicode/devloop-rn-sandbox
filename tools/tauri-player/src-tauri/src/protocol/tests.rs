use std::io::{self, Write};
use std::process::Command;
use std::sync::mpsc::{Receiver, Sender, TryRecvError, channel};
use std::{env, thread};

use serde_json::{Value, json};
use tauri::http::{HeaderName, Method, header};

use super::range::parse_range;
use super::*;
use crate::format::Youstory;
use crate::test_helpers::{SamplePiece, open_file_of, sample_manifest, with_sample_named};

const MIB: usize = 1_048_576;
const LARGE_SIZE: usize = MIB + 1000;
const SMALL_TEXT: &str = "0123456789ABCDEF";
const JSON_TEXT: &str = r#"{"t":1}"#;
const OTHER_TEXT: &str = "other";
const STORY: &str = "/v1/stories/sample.youstory";
const NOTHING: &str = "nothing at this address";

// Numbers one after the other, so that bytes from a wrong place show.
fn numbered_text(size: usize) -> String {
    let mut text: String = (0..=size / 8)
        .map(|number| format!("{number:07} "))
        .collect();
    text.truncate(size);
    text
}

fn sample_story() -> Youstory {
    let large_text = numbered_text(LARGE_SIZE);
    let pieces = [
        ("timeline/1.json", "15", JSON_TEXT),
        ("media/video/small.mp4", "5a", SMALL_TEXT),
        ("empty.json", "e0", ""),
        ("cover.bin", "0c", OTHER_TEXT),
        ("media/video/limit.mp4", "11", &large_text[..MIB]),
        ("media/video/large.mp4", "1a", &large_text),
    ];
    open_file_of(&pieces.map(|(name, sha256, text)| SamplePiece { name, sha256, text }))
}

fn sample_app() -> App {
    app(StoryFile::already_open(sample_story()))
}

fn app_without_a_file() -> App {
    app(StoryFile::at("missing/sample.youstory".into()))
}

// Checks what holds for every answer, then returns it.
fn send(app: &App, method: Method, path: &str, range: Option<&str>) -> Response<Vec<u8>> {
    let mut request = Request::builder()
        .method(method)
        .uri(format!("youstory://localhost{path}"));
    if let Some(range) = range {
        request = request.header(header::RANGE, range);
    }
    let response = answer(app, request.body(Vec::new()).unwrap());
    assert_eq!(value(&response, header::ACCESS_CONTROL_ALLOW_ORIGIN), "*");
    let length = response.body().len().to_string();
    assert_eq!(value(&response, header::CONTENT_LENGTH), length);
    response
}

fn get(app: &App, path: &str, range: Option<&str>) -> Response<Vec<u8>> {
    send(app, Method::GET, path, range)
}

fn get_in_story(app: &App, path: &str, range: Option<&str>) -> Response<Vec<u8>> {
    get(app, &in_story(path), range)
}

fn in_story(path: &str) -> String {
    format!("{STORY}{path}")
}

// The JSON of a 200 with the three headers of every whole body.
fn get_json(app: &App, path: &str) -> Value {
    let response = get(app, path, None);
    assert_eq!(response.status(), 200, "{path}");
    assert_eq!(value(&response, header::CONTENT_TYPE), "application/json");
    assert_eq!(response.headers().len(), 3, "{:?}", response.headers());
    serde_json::from_slice(response.body()).unwrap()
}

fn value(response: &Response<Vec<u8>>, name: HeaderName) -> &str {
    let found = response.headers().get(name);
    found.map_or("(none)", |found| found.to_str().unwrap())
}

// The text and the three headers of an error, and nothing that axum would add.
fn assert_fails(response: &Response<Vec<u8>>, status: u16, text: &str) {
    assert_eq!(response.status(), status);
    assert_eq!(response.body(), text.as_bytes());
    assert_eq!(value(response, header::CONTENT_TYPE), "text/plain");
    assert_eq!(response.headers().len(), 3, "{:?}", response.headers());
}

#[test]
fn one_range_gives_exactly_its_bytes_and_says_which() {
    let app = sample_app();
    let large_text = numbered_text(LARGE_SIZE);
    let (small, large) = (("/blob/5a", SMALL_TEXT), ("/blob/1a", large_text.as_str()));
    for ((path, text), range, first, last) in [
        (small, "bytes=0-1", 0, 1),
        (small, "bytes=5-9", 5, 9),
        (small, "bytes=15-15", 15, 15),
        (small, "bytes=12-16", 12, 15),
        (small, "bytes=7-", 7, 15),
        (small, "bytes=-3", 13, 15),
        (small, "bytes=-17", 0, 15),
        (small, "bytes=4-18446744073709551615", 4, 15),
        (small, "bytes=4-99999999999999999999999", 4, 15),
        (small, "bytes=-99999999999999999999999", 0, 15),
        (large, "bytes=524288-524299", 524_288, 524_299),
        (large, "bytes=0-", 0, MIB - 1),
        (large, "bytes=300-", 300, MIB + 299),
        (large, "bytes=1001-", 1001, LARGE_SIZE - 1),
        (large, "bytes=5-1048580", 5, MIB + 4),
        (large, "bytes=5-1048581", 5, MIB + 4),
        (large, "bytes=-1048577", 999, MIB + 998),
    ] {
        let response = get_in_story(&app, path, Some(range));
        assert_eq!(response.status(), 206, "{range}");
        assert!(*response.body() == text.as_bytes()[first..=last], "{range}");
        let content_range = format!("bytes {first}-{last}/{}", text.len());
        assert_eq!(value(&response, header::CONTENT_RANGE), content_range);
        assert_eq!(value(&response, header::ACCEPT_RANGES), "bytes");
        assert_eq!(value(&response, header::CONTENT_TYPE), "video/mp4");
    }
}

#[test]
fn a_bad_range_is_416_with_the_size_of_the_piece() {
    let app = sample_app();
    for (path, range, size) in [
        ("/blob/5a", "bytes=16-", 16),
        ("/blob/5a", "bytes=16-20", 16),
        ("/blob/5a", "bytes=99999999999999999999999-", 16),
        ("/blob/5a", "bytes=9-5", 16),
        ("/blob/5a", "bytes=-0", 16),
        ("/blob/e0", "bytes=0-", 0),
        ("/blob/e0", "bytes=0-0", 0),
        ("/blob/e0", "bytes=-1", 0),
        ("/blob/5a", "bytes=0-1,4-5", 16),
        ("/blob/5a", "bytes=-", 16),
        ("/blob/5a", "bytes=5", 16),
        ("/blob/5a", "bytes=+1-5", 16),
        ("/blob/5a", "bytes=1-x", 16),
        ("/blob/5a", "items=0-1", 16),
        ("/blob/5a", "", 16),
    ] {
        let response = get_in_story(&app, path, Some(range));
        assert_eq!(response.status(), 416, "{range}");
        let content_range = format!("bytes */{size}");
        assert_eq!(value(&response, header::CONTENT_RANGE), content_range);
    }
}

#[test]
fn a_range_at_the_largest_sizes_does_not_overflow() {
    let last = u64::MAX - 1;
    let range = format!("bytes={last}-{}", u64::MAX);
    assert_eq!(parse_range(&range, u64::MAX), Some((last, last)));
    assert_eq!(parse_range("bytes=-1", u64::MAX), Some((last, last)));
}

#[test]
fn without_a_range_a_body_of_at_most_1_mib_is_sent_whole() {
    let app = sample_app();
    let limit_text = numbered_text(MIB);
    for (path, content_type, text) in [
        ("/blob/5a", "video/mp4", SMALL_TEXT),
        ("/blob/15", "application/json", JSON_TEXT),
        ("/blob/0c", "application/octet-stream", OTHER_TEXT),
        ("/blob/e0", "application/json", ""),
        ("/blob/11", "video/mp4", &limit_text),
    ] {
        let response = get_in_story(&app, path, None);
        assert_eq!(response.status(), 200, "{path}");
        assert!(response.body() == text.as_bytes(), "{path}");
        assert_eq!(value(&response, header::CONTENT_TYPE), content_type);
        assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
    }
    let limit_manifest = limit_text.into_bytes();
    for manifest in [sample_story().manifest, limit_manifest] {
        let mut story = sample_story();
        story.manifest = manifest.clone();
        let app = super::app(StoryFile::already_open(story));
        for range in [None, Some("bytes=0-1")] {
            let response = get_in_story(&app, "/manifest.json", range);
            assert_eq!(response.status(), 200);
            assert!(*response.body() == manifest);
            assert_eq!(value(&response, header::CONTENT_TYPE), "application/json");
        }
    }
}

#[test]
fn without_a_range_a_larger_body_is_an_error_that_asks_for_one() {
    let mut story = sample_story();
    story.manifest = vec![b' '; MIB + 1];
    let app = app(StoryFile::already_open(story));
    for path in ["/blob/1a", "/manifest.json"] {
        let response = get_in_story(&app, path, None);
        assert_eq!(response.status(), 400, "{path}");
        assert_eq!(response.body(), b"larger than 1 MiB: a Range is required");
    }
}

#[test]
fn any_other_path_is_404() {
    let app = sample_app();
    for path in [
        "/",
        "/manifest",
        "/manifest.json/",
        "/blob",
        "/blob/",
        "/blob/5b",
        "/blob/5a/",
        "/5a",
    ] {
        assert_eq!(get_in_story(&app, path, None).status(), 404, "{path}");
    }
}

#[test]
fn any_other_method_is_405() {
    let app = sample_app();
    for method in [Method::POST, Method::HEAD, Method::OPTIONS] {
        for path in ["/manifest.json", "/blob/5a"] {
            let response = send(&app, method.clone(), &in_story(path), None);
            assert_eq!(response.status(), 405);
        }
    }
}

#[test]
fn a_read_that_comes_back_short_is_500() {
    let mut story = sample_story();
    // The last piece of the file, moved one byte past the end.
    story.pieces.get_mut("1a").unwrap().range.offset += 1;
    let app = app(StoryFile::already_open(story));
    let response = get_in_story(&app, "/blob/1a", Some("bytes=-4"));
    assert_eq!(response.status(), 500);
    assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
}

#[test]
fn an_address_counts_as_it_was_sent() {
    let app = sample_app();
    // %35 is an escaped 5, %6D an escaped m. The last three are not escapes of UTF-8 text.
    for path in [
        "/blob/%35a",
        "/%6Danifest.json",
        "%2Fmanifest.json",
        "/blob/5a%2F",
        "/blob//5a",
        "/blob/5a/5a",
        "/blob/?5a",
        "/blob/%",
        "/blob/%zz",
        "/blob/%ff",
    ] {
        assert_fails(&get_in_story(&app, path, None), 404, NOTHING);
    }
    for (path, text) in [("/blob/5a?a=1", SMALL_TEXT), ("/blob/15?", JSON_TEXT)] {
        let response = get_in_story(&app, path, None);
        assert_eq!(response.status(), 200, "{path}");
        assert_eq!(response.body(), text.as_bytes());
    }
    assert_eq!(get_in_story(&app, "/manifest.json?a=1", None).status(), 200);
}

#[test]
fn another_method_gets_the_same_405_at_every_address() {
    let app = sample_app();
    let mut paths = [
        "/manifest.json",
        "/blob/5a",
        "/blob/1a",
        "/blob/5b",
        "/blob/%ff",
    ]
    .map(in_story)
    .to_vec();
    paths.extend(["/", "/v1/stories", STORY].map(String::from));
    for method in [
        "HEAD", "POST", "PUT", "DELETE", "OPTIONS", "CONNECT", "OTHER",
    ] {
        for path in &paths {
            let method = Method::from_bytes(method.as_bytes()).unwrap();
            let response = send(&app, method, path, Some("bytes=0-1"));
            assert_fails(&response, 405, "only GET is answered");
        }
    }
}

#[test]
fn the_thread_that_asks_makes_the_answer() {
    let this_thread = || format!("{:?}", thread::current().id());
    let handler = move || async move { this_thread() };
    let file = StoryFile::already_open(sample_story());
    let router = router(Arc::new(file)).route("/thread", axum::routing::get(handler));
    let app = with_middleware(router);
    let request = Request::get("youstory://localhost/thread");
    let response = answer(&app, request.body(Vec::new()).unwrap());
    assert_eq!(response.body(), this_thread().as_bytes());
}

#[test]
fn v1_app_gives_the_name_and_version_with_and_without_a_file() {
    for app in [sample_app(), app_without_a_file()] {
        let response = get(&app, "/v1/app", None);
        assert_eq!(response.status(), 200);
        assert_eq!(value(&response, header::CONTENT_TYPE), "application/json");
        assert_eq!(response.headers().len(), 3, "{:?}", response.headers());
        let info: Value = serde_json::from_slice(response.body()).unwrap();
        let version = env!("CARGO_PKG_VERSION");
        assert_eq!(info, json!({ "name": "tauri-player", "version": version }));
    }
}

#[test]
fn an_unknown_address_of_the_api_is_answered_like_any_other() {
    for app in [sample_app(), app_without_a_file()] {
        for path in ["/v1", "/v1/", "/v1/unknown", "/v1/app/", "/v2/app", "/app"] {
            assert_fails(&get(&app, path, None), 404, NOTHING);
        }
    }
}

#[test]
fn another_method_gets_405_under_v1_with_and_without_a_file() {
    for app in [sample_app(), app_without_a_file()] {
        for method in [Method::HEAD, Method::POST, Method::OPTIONS] {
            for path in ["/v1/app", "/v1/unknown", "/v1/", "/v1"] {
                let response = send(&app, method.clone(), path, None);
                assert_fails(&response, 405, "only GET is answered");
            }
        }
    }
}

#[test]
fn outside_v1_get_gets_404_and_another_method_405_with_and_without_a_file() {
    for app in [sample_app(), app_without_a_file()] {
        // The first two are the addresses that the page asked for before there was a list.
        for path in ["/m/current", "/b/5a", "/b/%ff", "/", "/v2/app", "/v1x"] {
            assert_fails(&get(&app, path, Some("bytes=0-1")), 404, NOTHING);
            for method in [Method::HEAD, Method::POST, Method::OPTIONS] {
                let response = send(&app, method, path, Some("bytes=0-1"));
                assert_fails(&response, 405, "only GET is answered");
            }
        }
    }
}

#[test]
fn another_method_gets_405_under_a_version_that_does_not_exist() {
    for app in [sample_app(), app_without_a_file()] {
        for method in [Method::HEAD, Method::POST, Method::OPTIONS] {
            let response = send(&app, method, "/v2/app", None);
            assert_fails(&response, 405, "only GET is answered");
        }
    }
}

#[test]
fn every_kind_of_answer_has_the_origin_header_once() {
    let mut story = sample_story();
    story.pieces.get_mut("1a").unwrap().range.offset += 1;
    let app = app(StoryFile::already_open(story));
    for (method, path, range, status) in [
        (Method::GET, in_story("/manifest.json"), None, 200),
        (Method::GET, "/v1/app".into(), None, 200),
        (Method::GET, "/v1/stories".into(), None, 200),
        (Method::GET, STORY.into(), None, 200),
        (Method::GET, in_story("/blob/5a"), Some("bytes=0-1"), 206),
        (Method::GET, in_story("/blob/1a"), None, 400),
        (Method::GET, in_story("/blob/5b"), None, 404),
        (Method::HEAD, in_story("/blob/5a"), None, 405),
        (Method::GET, in_story("/blob/5a"), Some("bytes=16-"), 416),
        (Method::GET, in_story("/blob/1a"), Some("bytes=-4"), 500),
    ] {
        let response = send(&app, method, &path, range);
        assert_eq!(response.status(), status, "{path}");
        let origins = response
            .headers()
            .get_all(header::ACCESS_CONTROL_ALLOW_ORIGIN);
        assert_eq!(origins.iter().collect::<Vec<_>>(), ["*"], "{path}");
    }
}

#[test]
fn the_openapi_document_shows_v1_app_and_its_answer() {
    let document = serde_json::to_value(api_routes().into_openapi()).unwrap();
    assert_eq!(document["info"]["title"], "tauri-player");
    let paths = document["paths"].as_object().unwrap();
    let addresses = [
        "/v1/app",
        "/v1/stories",
        "/v1/stories/{file}",
        "/v1/stories/{file}/blob/{sha256}",
        "/v1/stories/{file}/manifest.json",
    ];
    assert_eq!(paths.keys().collect::<Vec<_>>(), addresses);
    let answer = &paths["/v1/app"]["get"]["responses"]["200"]["content"]["application/json"];
    assert_eq!(answer["schema"]["$ref"], "#/components/schemas/AppInfo");
    let info = &document["components"]["schemas"]["AppInfo"];
    assert_eq!(info["required"], json!(["name", "version"]));
    for field in ["name", "version"] {
        assert_eq!(info["properties"][field]["type"], "string");
    }
}

#[test]
fn the_openapi_document_shows_the_parameters_and_answers_of_the_stories() {
    let document = serde_json::to_value(api_routes().into_openapi()).unwrap();
    for (path, expected_names, expected_answers) in [
        ("", "", "200 json"),
        ("/{file}", "file", "200 json, 404 plain, 500 plain"),
        (
            "/{file}/manifest.json",
            "file",
            "200 json, 400 plain, 404 plain, 409 plain",
        ),
        (
            "/{file}/blob/{sha256}",
            "file, sha256",
            "200 octet-stream, 206 octet-stream, 400 plain, 404 plain, 409 plain, 416 plain, 500 plain",
        ),
    ] {
        let get = &document["paths"][format!("/v1/stories{path}")]["get"];
        let parameters = get["parameters"].as_array().into_iter().flatten();
        let names = parameters.map(|parameter| parameter["name"].as_str().unwrap());
        assert_eq!(names.collect::<Vec<_>>().join(", "), expected_names);
        let responses = get["responses"].as_object().unwrap().iter();
        let answers = responses.map(|(status, response)| {
            let content_type = response["content"].as_object().unwrap().keys().next();
            let (_, kind) = content_type.unwrap().split_once('/').unwrap();
            format!("{status} {kind}")
        });
        assert_eq!(answers.collect::<Vec<_>>().join(", "), expected_answers);
    }
    // Without a schema the content is raw bytes.
    let piece = &document["paths"]["/v1/stories/{file}/blob/{sha256}"]["get"]["responses"];
    for status in ["200", "206"] {
        let expected = json!({ "application/octet-stream": {} });
        assert_eq!(piece[status]["content"], expected, "{status}");
    }
}

#[test]
fn the_list_has_the_file_name_alone_and_needs_no_file() {
    for (path, names) in [
        ("missing/sample.youstory", vec!["sample.youstory"]),
        ("missing/a b.youstory", vec!["a b.youstory"]),
        ("/", vec![]),
        ("missing/..", vec![]),
    ] {
        let app = app(StoryFile::at(path.into()));
        assert_eq!(get_json(&app, "/v1/stories"), json!({ "stories": names }));
    }
}

#[test]
fn a_file_is_opened_by_its_escaped_name_and_then_answers() {
    for (name, escaped) in [
        ("sample.youstory", "sample.youstory"),
        ("a b.youstory", "a%20b.youstory"),
        ("100%.youstory", "100%25.youstory"),
        ("%41.youstory", "%2541.youstory"),
        ("ü?#&+{x}.youstory", "%C3%BC%3F%23%26%2B%7Bx%7D.youstory"),
    ] {
        with_sample_named(name, |path| {
            let app = app(StoryFile::at(path.into()));
            let address = format!("/v1/stories/{escaped}");
            let manifest = format!("{address}/manifest.json");
            let expected = json!({ "file": name, "manifest": manifest });
            assert_eq!(get_json(&app, &address), expected);
            assert_eq!(get_json(&app, &manifest), sample_manifest());
            let piece = format!("{address}/blob/71e1b2");
            assert_eq!(get_json(&app, &piece), json!({ "t": 1 }));
        });
    }
}

#[test]
fn the_answer_to_an_opening_does_not_repeat_how_the_name_was_spelled() {
    let app = sample_app();
    let expected = json!({ "file": "sample.youstory", "manifest": in_story("/manifest.json") });
    for spelling in [
        "sample.youstory",
        "%73ample%2eyoustory",
        "sample.youstory?a=1",
    ] {
        let address = format!("/v1/stories/{spelling}");
        assert_eq!(get_json(&app, &address), expected);
    }
}

#[test]
fn a_name_that_is_not_in_the_list_is_404_at_every_address_of_a_file() {
    for app in [sample_app(), app_without_a_file()] {
        for name in [
            "other.youstory",
            "Sample.youstory",
            "sample.youstory%20",
            "..%2Fother.youstory",
            "..%2Fsample.youstory",
            "missing%2Fsample.youstory",
            "sample.youstory%2F",
            "",
            "%",
            "%zz",
            "%ff",
            "sample.youstory%",
            "sample.youstory%ff",
        ] {
            for end in ["", "/manifest.json", "/blob/5a"] {
                let address = format!("/v1/stories/{name}{end}");
                assert_fails(&get(&app, &address, None), 404, NOTHING);
            }
        }
    }
}

// axum leaves a broken escape in the name as it is, so it would be equal to a name that has one.
#[test]
fn a_broken_escape_is_404_even_when_a_file_is_called_so() {
    for name in ["100%.youstory", "%zz.youstory", "%4.youstory", "100%"] {
        with_sample_named(name, |path| {
            let app = app(StoryFile::at(path.into()));
            let escaped = format!("/v1/stories/{}", name.replace('%', "%25"));
            assert_eq!(get(&app, &escaped, None).status(), 200);
            for end in ["", "/manifest.json", "/blob/71e1b2"] {
                let address = format!("/v1/stories/{name}{end}");
                assert_fails(&get(&app, &address, None), 404, NOTHING);
            }
        });
    }
}

#[test]
fn before_the_opening_the_manifest_and_the_pieces_are_409() {
    let app = app_without_a_file();
    let text = "not open yet: open it first with GET /v1/stories/sample.youstory";
    for path in ["/manifest.json", "/blob/5a", "/blob/5b"] {
        assert_fails(&get_in_story(&app, path, Some("bytes=0-1")), 409, text);
    }
    for path in [
        "/",
        "/blob",
        "/blob/",
        "/blob/5a/",
        "/blob/%",
        "/blob/%zz",
        "/blob/%ff",
    ] {
        assert_fails(&get_in_story(&app, path, None), 404, NOTHING);
    }
}

#[test]
fn openings_at_the_same_time_get_the_same_answer() {
    with_sample_named("sample.youstory", |path| {
        let app = app(StoryFile::at(path.into()));
        let expected = json!({ "file": "sample.youstory", "manifest": in_story("/manifest.json") });
        thread::scope(|scope| {
            for _ in 0..8 {
                scope.spawn(|| assert_eq!(get_json(&app, STORY), expected));
            }
        });
    });
}

// The test harness keeps stderr to itself, so a log test starts itself once more and reads it there.
fn assert_log(test: &str, send_requests: impl FnOnce(), lines: &[String]) {
    assert_log_in_form(None, test, send_requests, lines);
}

fn assert_log_in_form(
    form: Option<&str>,
    test: &str,
    send_requests: impl FnOnce(),
    lines: &[String],
) {
    let lines = if cfg!(debug_assertions) { lines } else { &[] };
    let expected: String = lines.iter().map(|line| format!("{line}\n")).collect();
    if let Some(log) = log_of(form, test, send_requests) {
        assert_eq!(log, expected);
    }
}

// None in the second run, which only sends the requests.
fn log_of(form: Option<&str>, test: &str, send_requests: impl FnOnce()) -> Option<String> {
    const SECOND_RUN: &str = "TAURI_PLAYER_LOG_TEST";
    if env::var_os(SECOND_RUN).is_some() {
        send_requests();
        return None;
    }
    let output = Command::new(env::current_exe().unwrap())
        .args(["--exact", "--nocapture"])
        .arg(format!("protocol::tests::{test}"))
        .env(SECOND_RUN, "1")
        .env_remove("YOUSTORY_LOG")
        .envs(form.map(|form| ("YOUSTORY_LOG", form)))
        .output()
        .unwrap();
    assert!(output.status.success(), "{output:?}");
    Some(String::from_utf8(output.stderr).unwrap())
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
        format!("{method} {path} {status}")
    });
    let test = "a_debug_build_writes_one_line_for_each_request";
    assert_log(test, send_requests, &lines);
}

// The sample story with other hashes and names, and its last piece moved one byte past the end.
fn story_for_the_log() -> Youstory {
    let mut story = sample_story();
    story.pieces.get_mut("1a").unwrap().range.offset += 1;
    for (hash, new_hash, name) in [
        ("15", "cabcdfd80123", "story.json"),
        ("5a", "25d9ad6f0123", "media/video/s001.mp4"),
        ("0c", "25d9ad6f4567", "media/video/s002.mp4"),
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
            "25d9ad6f 206 media/video/s001.mp4",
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
    };
    let lines = requests.map(|(_, _, line)| format!("GET {STORY}/blob/{line}"));
    let test = "the_line_of_a_found_piece_has_a_short_hash_and_its_name";
    assert_log(test, send_requests, &lines);
}

// A path under /v1/stories/ in the story for the log, and the Range.
type LogRequest = (&'static str, Option<&'static str>);

const JSON: LogRequest = ("sample.youstory/blob/cabcdfd80123", None);
const VIDEO: LogRequest = ("sample.youstory/blob/25d9ad6f0123", Some("bytes=0-1"));
const VIDEO_416: LogRequest = ("sample.youstory/blob/25d9ad6f0123", Some("bytes=16-"));
const VIDEO_RESPELLED: LogRequest = ("sample%2Eyoustory/blob/25d9ad6f0123", Some("bytes=2-3"));
const SAME_SHORT_HASH: LogRequest = ("sample.youstory/blob/25d9ad6f4567", Some("bytes=0-1"));
const ODD_NAME: LogRequest = ("sample.youstory/blob/ééééééééé", Some("bytes=0-1"));

const JSON_LINE: &str = "GET /v1/stories/sample.youstory/blob/cabcdfd8 200 story.json";
const VIDEO_LINE: &str = "GET /v1/stories/sample.youstory/blob/25d9ad6f 206 media/video/s001.mp4";
const VIDEO_416_LINE: &str =
    "GET /v1/stories/sample.youstory/blob/25d9ad6f 416 media/video/s001.mp4";
const SAME_SHORT_HASH_LINE: &str =
    "GET /v1/stories/sample.youstory/blob/25d9ad6f 206 media/video/s002.mp4";
const ODD_NAME_LINE: &str =
    r"GET /v1/stories/sample.youstory/blob/éééééééé 206 é b\r\nGET /\u{1b}[2J.mp4";

fn app_for_the_log() -> App {
    app(StoryFile::already_open(story_for_the_log()))
}

fn send_for_the_log(app: &App, (path, range): LogRequest) {
    get(app, &format!("/v1/stories/{path}"), range);
}

#[test]
fn the_short_log_counts_the_parts_that_directly_follow_the_first() {
    // Each row is what one app is asked for, and its log.
    let rows = [
        (
            vec![VIDEO, VIDEO, VIDEO_RESPELLED, VIDEO, JSON],
            vec![
                VIDEO_LINE,
                "    + 3 more parts of media/video/s001.mp4",
                JSON_LINE,
            ],
        ),
        (
            vec![VIDEO, VIDEO, VIDEO, VIDEO_416, VIDEO_416, VIDEO, JSON],
            vec![
                VIDEO_LINE,
                "    + 2 more parts of media/video/s001.mp4",
                VIDEO_416_LINE,
                VIDEO_416_LINE,
                VIDEO_LINE,
                JSON_LINE,
            ],
        ),
        (
            vec![VIDEO, SAME_SHORT_HASH, VIDEO, SAME_SHORT_HASH],
            vec![
                VIDEO_LINE,
                SAME_SHORT_HASH_LINE,
                VIDEO_LINE,
                SAME_SHORT_HASH_LINE,
            ],
        ),
        (
            vec![VIDEO, JSON, JSON],
            vec![VIDEO_LINE, JSON_LINE, JSON_LINE],
        ),
        (
            vec![ODD_NAME, ODD_NAME, VIDEO, VIDEO],
            vec![
                ODD_NAME_LINE,
                r"    + 1 more part of é b\r\nGET /\u{1b}[2J.mp4",
                VIDEO_LINE,
            ],
        ),
    ];
    let send_requests = || {
        for (requests, _) in &rows {
            let app = app_for_the_log();
            for request in requests {
                send_for_the_log(&app, *request);
            }
        }
    };
    let lines = rows.iter().flat_map(|(_, lines)| lines);
    let lines: Vec<_> = lines.map(|line| line.to_string()).collect();
    let test = "the_short_log_counts_the_parts_that_directly_follow_the_first";
    assert_log(test, send_requests, &lines);
}

// Accepts no text while the other end of the gate exists, then hands every text on.
struct GatedOutput {
    gate: Receiver<()>,
    texts: Sender<String>,
}

impl Write for GatedOutput {
    fn write(&mut self, text: &[u8]) -> io::Result<usize> {
        // Nothing is ever sent through the gate, so this waits until its other end is dropped.
        let _ = self.gate.recv();
        let _ = self.texts.send(String::from_utf8(text.into()).unwrap());
        Ok(text.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

// The app, the end of the gate that keeps it closed, and what the log has written.
fn app_with_gated_log() -> (App, Sender<()>, Receiver<String>) {
    let (closed_gate, gate) = channel();
    let (texts, written) = channel();
    let log = RequestLog::start(false, GatedOutput { gate, texts });
    let router = router(Arc::new(StoryFile::already_open(story_for_the_log())));
    let app = with_middleware_and_log(router, Some(log));
    (app, closed_gate, written)
}

#[test]
fn requests_are_answered_while_the_log_cannot_be_written() {
    let (app, closed_gate, written) = app_with_gated_log();
    let paths: Vec<_> = (0..1000).map(|number| format!("/{number}")).collect();
    for path in &paths {
        assert_fails(&get(&app, path, None), 404, NOTHING);
    }
    assert_eq!(written.try_recv(), Err(TryRecvError::Empty));
    drop(closed_gate);
    // The app ends when everything in the queue is written.
    drop(app);
    let lines: Vec<_> = paths
        .iter()
        .map(|path| format!("GET {path} 404\n"))
        .collect();
    assert_eq!(written.try_iter().collect::<Vec<_>>(), lines);
}

#[cfg(debug_assertions)]
#[test]
fn two_apps_do_not_share_a_count() {
    let (first, first_gate, first_log) = app_with_gated_log();
    let (second, second_gate, second_log) = app_with_gated_log();
    drop((first_gate, second_gate));
    let (video_line, json_line) = (format!("{VIDEO_LINE}\n"), format!("{JSON_LINE}\n"));
    send_for_the_log(&first, VIDEO);
    // From here on the first app has a run that the second could take over.
    assert_eq!(first_log.recv().unwrap(), video_line);
    send_for_the_log(&second, VIDEO);
    send_for_the_log(&second, JSON);
    assert_eq!(second_log.recv().unwrap(), video_line);
    assert_eq!(second_log.recv().unwrap(), json_line);
    send_for_the_log(&first, VIDEO);
    send_for_the_log(&first, JSON);
    let count_line = "    + 1 more part of media/video/s001.mp4\n";
    assert_eq!(
        first_log.recv().unwrap(),
        format!("{count_line}{json_line}")
    );
}

#[test]
fn the_full_log_has_every_request_and_the_bytes_of_every_part() {
    let (path, _) = VIDEO;
    let send_requests = || {
        let app = app_for_the_log();
        for range in ["bytes=0-7", "bytes=8-", "bytes=8-", "bytes=16-"] {
            send_for_the_log(&app, (path, Some(range)));
        }
        send_for_the_log(&app, JSON);
    };
    let [first, second] = ["0-7", "8-15"].map(|bytes| format!("{VIDEO_LINE} bytes {bytes}"));
    let lines = [
        first,
        second.clone(),
        second,
        VIDEO_416_LINE.into(),
        JSON_LINE.into(),
    ];
    let test = "the_full_log_has_every_request_and_the_bytes_of_every_part";
    assert_log_in_form(Some("all"), test, send_requests, &lines);
}

// Which lines come depends on the order of the threads, but not what they add up to.
#[cfg(debug_assertions)]
#[test]
fn lines_and_counts_of_several_threads_add_up() {
    const THREADS: usize = 4;
    const ROUNDS: usize = 100;
    let send_requests = || {
        let app = app_for_the_log();
        thread::scope(|scope| {
            for _ in 0..THREADS {
                scope.spawn(|| {
                    for request in [VIDEO, VIDEO, VIDEO, VIDEO_416].repeat(ROUNDS) {
                        send_for_the_log(&app, request);
                    }
                });
            }
        });
        send_for_the_log(&app, JSON);
    };
    let test = "lines_and_counts_of_several_threads_add_up";
    let Some(log) = log_of(None, test, send_requests) else {
        return;
    };
    let (mut parts, mut failures, mut previous) = (0, 0, "");
    for line in log.lines() {
        match line {
            VIDEO_LINE => parts += 1,
            VIDEO_416_LINE => failures += 1,
            JSON_LINE => {}
            _ => {
                assert_eq!(previous, VIDEO_LINE, "{line}");
                let (count, _) = line["    + ".len()..].split_once(" more part").unwrap();
                parts += count.parse::<usize>().unwrap();
            }
        }
        previous = line;
    }
    assert_eq!(parts, THREADS * ROUNDS * 3);
    assert_eq!(failures, THREADS * ROUNDS);
    assert_eq!(previous, JSON_LINE);
}
