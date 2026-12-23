use std::process::Command;
use std::{env, thread};

use serde_json::{Value, json};
use tauri::http::{HeaderName, Method, header};

use super::range::parse_range;
use super::*;
use crate::format::Youstory;
use crate::test_helpers::{SamplePiece, open_file_of};

const MIB: usize = 1_048_576;
const LARGE_SIZE: usize = MIB + 1000;
const SMALL_TEXT: &str = "0123456789ABCDEF";
const JSON_TEXT: &str = r#"{"t":1}"#;
const OTHER_TEXT: &str = "other";
const NOT_OPEN: &str = "cannot open the file";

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
    app(Ok(sample_story()))
}

fn app_without_a_file() -> App {
    app(Err(NOT_OPEN.into()))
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
    let (small, large) = (("/b/5a", SMALL_TEXT), ("/b/1a", large_text.as_str()));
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
        let response = get(&app, path, Some(range));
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
        ("/b/5a", "bytes=16-", 16),
        ("/b/5a", "bytes=16-20", 16),
        ("/b/5a", "bytes=99999999999999999999999-", 16),
        ("/b/5a", "bytes=9-5", 16),
        ("/b/5a", "bytes=-0", 16),
        ("/b/e0", "bytes=0-", 0),
        ("/b/e0", "bytes=0-0", 0),
        ("/b/e0", "bytes=-1", 0),
        ("/b/5a", "bytes=0-1,4-5", 16),
        ("/b/5a", "bytes=-", 16),
        ("/b/5a", "bytes=5", 16),
        ("/b/5a", "bytes=+1-5", 16),
        ("/b/5a", "bytes=1-x", 16),
        ("/b/5a", "items=0-1", 16),
        ("/b/5a", "", 16),
    ] {
        let response = get(&app, path, Some(range));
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
        ("/b/5a", "video/mp4", SMALL_TEXT),
        ("/b/15", "application/json", JSON_TEXT),
        ("/b/0c", "application/octet-stream", OTHER_TEXT),
        ("/b/e0", "application/json", ""),
        ("/b/11", "video/mp4", &limit_text),
    ] {
        let response = get(&app, path, None);
        assert_eq!(response.status(), 200, "{path}");
        assert!(response.body() == text.as_bytes(), "{path}");
        assert_eq!(value(&response, header::CONTENT_TYPE), content_type);
        assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
    }
    let limit_manifest = limit_text.into_bytes();
    for manifest in [sample_story().manifest, limit_manifest] {
        let mut story = sample_story();
        story.manifest = manifest.clone();
        let app = super::app(Ok(story));
        for range in [None, Some("bytes=0-1")] {
            let response = get(&app, "/m/current", range);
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
    let app = app(Ok(story));
    for path in ["/b/1a", "/m/current"] {
        let response = get(&app, path, None);
        assert_eq!(response.status(), 400, "{path}");
        assert_eq!(response.body(), b"larger than 1 MiB: a Range is required");
    }
}

#[test]
fn any_other_path_is_404() {
    let app = sample_app();
    for path in [
        "/",
        "/m",
        "/m/current/",
        "/b",
        "/b/",
        "/b/5b",
        "/b/5a/",
        "/5a",
    ] {
        assert_eq!(get(&app, path, None).status(), 404, "{path}");
    }
}

#[test]
fn any_other_method_is_405() {
    let app = sample_app();
    for method in [Method::POST, Method::HEAD, Method::OPTIONS] {
        for path in ["/m/current", "/b/5a"] {
            assert_eq!(send(&app, method.clone(), path, None).status(), 405);
        }
    }
}

#[test]
fn a_read_that_comes_back_short_is_500() {
    let mut story = sample_story();
    // The last piece of the file, moved one byte past the end.
    story.pieces.get_mut("1a").unwrap().range.offset += 1;
    let app = app(Ok(story));
    let response = get(&app, "/b/1a", Some("bytes=-4"));
    assert_eq!(response.status(), 500);
    assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
}

#[test]
fn an_address_counts_as_it_was_sent() {
    let app = sample_app();
    // %35 is an escaped 5, %63 an escaped c. The last three are not escapes of UTF-8 text.
    for path in [
        "/b/%35a",
        "/m/%63urrent",
        "/m%2Fcurrent",
        "/b/5a%2F",
        "/b//5a",
        "/b/5a/5a",
        "/b/?5a",
        "/b/%",
        "/b/%zz",
        "/b/%ff",
    ] {
        assert_fails(&get(&app, path, None), 404, "nothing at this address");
    }
    for (path, text) in [("/b/5a?a=1", SMALL_TEXT), ("/b/15?", JSON_TEXT)] {
        let response = get(&app, path, None);
        assert_eq!(response.status(), 200, "{path}");
        assert_eq!(response.body(), text.as_bytes());
    }
    assert_eq!(get(&app, "/m/current?a=1", None).status(), 200);
}

#[test]
fn another_method_gets_the_same_405_at_every_address() {
    let app = sample_app();
    for method in [
        "HEAD", "POST", "PUT", "DELETE", "OPTIONS", "CONNECT", "OTHER",
    ] {
        for path in ["/m/current", "/b/5a", "/b/1a", "/b/5b", "/b/%ff", "/"] {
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
    let file = Arc::new(Ok(sample_story()));
    let router = router(file).route("/thread", axum::routing::get(handler));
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
    let (app, app_without_a_file) = (sample_app(), app_without_a_file());
    for path in ["/v1", "/v1/", "/v1/unknown", "/v1/app/", "/v2/app", "/app"] {
        assert_fails(&get(&app, path, None), 404, "nothing at this address");
        assert_fails(&get(&app_without_a_file, path, None), 500, NOT_OPEN);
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
fn without_a_file_get_gets_the_reason_and_another_method_405_outside_v1() {
    let app = app_without_a_file();
    for path in ["/m/current", "/b/5a", "/b/%ff", "/", "/v2/app", "/v1x"] {
        assert_fails(&get(&app, path, Some("bytes=0-1")), 500, NOT_OPEN);
        for method in [Method::HEAD, Method::POST, Method::OPTIONS] {
            let response = send(&app, method, path, Some("bytes=0-1"));
            assert_fails(&response, 405, "only GET is answered");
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
    let app = app(Ok(story));
    for (method, path, range, status) in [
        (Method::GET, "/m/current", None, 200),
        (Method::GET, "/v1/app", None, 200),
        (Method::GET, "/b/5a", Some("bytes=0-1"), 206),
        (Method::GET, "/b/1a", None, 400),
        (Method::GET, "/b/5b", None, 404),
        (Method::HEAD, "/b/5a", None, 405),
        (Method::GET, "/b/5a", Some("bytes=16-"), 416),
        (Method::GET, "/b/1a", Some("bytes=-4"), 500),
    ] {
        let response = send(&app, method, path, range);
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
    assert_eq!(paths.keys().collect::<Vec<_>>(), ["/v1/app"]);
    let answer = &paths["/v1/app"]["get"]["responses"]["200"]["content"]["application/json"];
    assert_eq!(answer["schema"]["$ref"], "#/components/schemas/AppInfo");
    let info = &document["components"]["schemas"]["AppInfo"];
    assert_eq!(info["required"], json!(["name", "version"]));
    for field in ["name", "version"] {
        assert_eq!(info["properties"][field]["type"], "string");
    }
}

// The test harness keeps stderr to itself, so this test starts itself once more and reads it there.
#[test]
fn a_debug_build_writes_one_line_for_each_request() {
    const SECOND_RUN: &str = "TAURI_PLAYER_LOG_TEST";
    if env::var_os(SECOND_RUN).is_some() {
        let app = sample_app();
        get(&app, "/v1/app?a=1", None);
        get(&app, "/b/%35a", None);
        send(&app, Method::HEAD, "/b/5a", None);
        return;
    }
    let output = Command::new(env::current_exe().unwrap())
        .args(["--exact", "--nocapture"])
        .arg("protocol::tests::a_debug_build_writes_one_line_for_each_request")
        .env(SECOND_RUN, "1")
        .output()
        .unwrap();
    let lines = "GET /v1/app 200\nGET /b/%35a 404\nHEAD /b/5a 405\n";
    let expected = if cfg!(debug_assertions) { lines } else { "" };
    assert_eq!(String::from_utf8(output.stderr).unwrap(), expected);
}
