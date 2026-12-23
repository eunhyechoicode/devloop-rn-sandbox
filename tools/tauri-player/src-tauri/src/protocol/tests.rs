use std::thread;

use tauri::http::{HeaderName, header};

use super::range::parse_range;
use super::*;
use crate::test_helpers::{SamplePiece, open_file_of};

const MIB: usize = 1_048_576;
const LARGE_SIZE: usize = MIB + 1000;
const SMALL_TEXT: &str = "0123456789ABCDEF";
const JSON_TEXT: &str = r#"{"t":1}"#;
const OTHER_TEXT: &str = "other";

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

fn sample_router() -> Router {
    router(sample_story())
}

// Checks what holds for every answer, then returns it.
fn send(router: &Router, method: Method, path: &str, range: Option<&str>) -> Response<Vec<u8>> {
    let mut request = Request::builder()
        .method(method)
        .uri(format!("youstory://localhost{path}"));
    if let Some(range) = range {
        request = request.header(header::RANGE, range);
    }
    let response = answer(router, request.body(Vec::new()).unwrap());
    assert_eq!(value(&response, header::ACCESS_CONTROL_ALLOW_ORIGIN), "*");
    let length = response.body().len().to_string();
    assert_eq!(value(&response, header::CONTENT_LENGTH), length);
    response
}

fn get(router: &Router, path: &str, range: Option<&str>) -> Response<Vec<u8>> {
    send(router, Method::GET, path, range)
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
    let router = sample_router();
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
        let response = get(&router, path, Some(range));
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
    let router = sample_router();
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
        let response = get(&router, path, Some(range));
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
    let router = sample_router();
    let limit_text = numbered_text(MIB);
    for (path, content_type, text) in [
        ("/b/5a", "video/mp4", SMALL_TEXT),
        ("/b/15", "application/json", JSON_TEXT),
        ("/b/0c", "application/octet-stream", OTHER_TEXT),
        ("/b/e0", "application/json", ""),
        ("/b/11", "video/mp4", &limit_text),
    ] {
        let response = get(&router, path, None);
        assert_eq!(response.status(), 200, "{path}");
        assert!(response.body() == text.as_bytes(), "{path}");
        assert_eq!(value(&response, header::CONTENT_TYPE), content_type);
        assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
    }
    let limit_manifest = limit_text.into_bytes();
    for manifest in [sample_story().manifest, limit_manifest] {
        let mut story = sample_story();
        story.manifest = manifest.clone();
        let router = super::router(story);
        for range in [None, Some("bytes=0-1")] {
            let response = get(&router, "/m/current", range);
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
    let router = router(story);
    for path in ["/b/1a", "/m/current"] {
        let response = get(&router, path, None);
        assert_eq!(response.status(), 400, "{path}");
        assert_eq!(response.body(), b"larger than 1 MiB: a Range is required");
    }
}

#[test]
fn any_other_path_is_404() {
    let router = sample_router();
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
        assert_eq!(get(&router, path, None).status(), 404, "{path}");
    }
}

#[test]
fn any_other_method_is_405() {
    let router = sample_router();
    for method in [Method::POST, Method::HEAD, Method::OPTIONS] {
        for path in ["/m/current", "/b/5a"] {
            assert_eq!(send(&router, method.clone(), path, None).status(), 405);
        }
    }
}

#[test]
fn a_read_that_comes_back_short_is_500() {
    let mut story = sample_story();
    // The last piece of the file, moved one byte past the end.
    story.pieces.get_mut("1a").unwrap().range.offset += 1;
    let router = router(story);
    let response = get(&router, "/b/1a", Some("bytes=-4"));
    assert_eq!(response.status(), 500);
    assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
}

#[test]
fn an_address_counts_as_it_was_sent() {
    let router = sample_router();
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
        assert_fails(&get(&router, path, None), 404, "nothing at this address");
    }
    for (path, text) in [("/b/5a?a=1", SMALL_TEXT), ("/b/15?", JSON_TEXT)] {
        let response = get(&router, path, None);
        assert_eq!(response.status(), 200, "{path}");
        assert_eq!(response.body(), text.as_bytes());
    }
    assert_eq!(get(&router, "/m/current?a=1", None).status(), 200);
}

#[test]
fn another_method_gets_the_same_405_at_every_address() {
    let router = sample_router();
    for method in [
        "HEAD", "POST", "PUT", "DELETE", "OPTIONS", "CONNECT", "OTHER",
    ] {
        for path in ["/m/current", "/b/5a", "/b/1a", "/b/5b", "/b/%ff", "/"] {
            let method = Method::from_bytes(method.as_bytes()).unwrap();
            let response = send(&router, method, path, Some("bytes=0-1"));
            assert_fails(&response, 405, "only GET is answered");
        }
    }
}

#[test]
fn the_thread_that_asks_makes_the_answer() {
    let this_thread = || format!("{:?}", thread::current().id());
    let handler = move || async move { this_thread() };
    let router = sample_router().route("/thread", axum::routing::get(handler));
    let request = Request::get("youstory://localhost/thread");
    let response = answer(&router, request.body(Vec::new()).unwrap());
    assert_eq!(response.body(), this_thread().as_bytes());
}
