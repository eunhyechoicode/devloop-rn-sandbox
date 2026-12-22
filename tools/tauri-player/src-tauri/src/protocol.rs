// The answers of the app-internal address: /m/current is the manifest, /b/<sha256> is one piece.
// Each answer is made by the caller's own thread: on macOS, answering a cancelled request from
// another thread can stop the app (wry issue 1822).
use std::fs::File;
use std::os::unix::fs::FileExt;

use tauri::http::response::Builder;
use tauri::http::{HeaderValue, Method, Request, Response, StatusCode, header};

use crate::digits::is_digits;
use crate::format::{ByteRange, Piece, Youstory};

const MANIFEST_PATH: &str = "/m/current";
const PIECE_PATH_START: &str = "/b/";
const MAX_BODY_SIZE: u64 = 1024 * 1024;

const RANGE_UNIT: &str = "bytes";
const RANGE_START: &str = "bytes=";
// Only this app's own page can reach the address, so its origin does not have to be named.
const ANY_ORIGIN: &str = "*";

const VIDEO_TYPE: &str = "video/mp4";
const JSON_TYPE: &str = "application/json";
const OTHER_TYPE: &str = "application/octet-stream";
const ERROR_TYPE: &str = "text/plain";

const ONLY_GET: &str = "only GET is answered";
const NOTHING_HERE: &str = "nothing at this address";
const RANGE_REQUIRED: &str = "larger than 1 MiB: a Range is required";
const BAD_RANGE: &str = "not one range inside the piece";
const READ_FAILED: &str = "cannot read the piece";

pub fn answer(request: &Request<Vec<u8>>, story: &Youstory) -> Response<Vec<u8>> {
    if request.method() != Method::GET {
        return failure(StatusCode::METHOD_NOT_ALLOWED, ONLY_GET);
    }
    let path = request.uri().path();
    if path == MANIFEST_PATH {
        return serve_manifest(&story.manifest);
    }
    let piece = path
        .strip_prefix(PIECE_PATH_START)
        .and_then(|sha256| story.pieces.get(sha256));
    match piece {
        Some(piece) => serve_blob(&story.file, piece, request.headers().get(header::RANGE)),
        None => failure(StatusCode::NOT_FOUND, NOTHING_HERE),
    }
}

// Always the whole manifest or an error: a Range is ignored, so the page never gets partial JSON.
fn serve_manifest(manifest: &[u8]) -> Response<Vec<u8>> {
    if manifest.len() as u64 > MAX_BODY_SIZE {
        return failure(StatusCode::BAD_REQUEST, RANGE_REQUIRED);
    }
    finish(start(StatusCode::OK, JSON_TYPE), manifest.to_vec())
}

fn serve_blob(file: &File, piece: &Piece, range: Option<&HeaderValue>) -> Response<Vec<u8>> {
    let ByteRange { offset, size } = piece.range;
    let content_type = content_type(&piece.name);
    let Some(range) = range else {
        if size > MAX_BODY_SIZE {
            return failure(StatusCode::BAD_REQUEST, RANGE_REQUIRED);
        }
        return send_part(file, piece.range, start(StatusCode::OK, content_type));
    };
    let asked = range.to_str().ok().and_then(|text| parse_range(text, size));
    let Some((first, last)) = asked else {
        return bad_range(size);
    };
    let content_range = format!("{RANGE_UNIT} {first}-{last}/{size}");
    let head = start(StatusCode::PARTIAL_CONTENT, content_type)
        .header(header::ACCEPT_RANGES, RANGE_UNIT)
        .header(header::CONTENT_RANGE, content_range);
    let part = ByteRange {
        offset: offset + first,
        size: last - first + 1,
    };
    send_part(file, part, head)
}

fn bad_range(size: u64) -> Response<Vec<u8>> {
    let head = start(StatusCode::RANGE_NOT_SATISFIABLE, ERROR_TYPE)
        .header(header::CONTENT_RANGE, format!("{RANGE_UNIT} */{size}"));
    finish(head, BAD_RANGE.into())
}

fn content_type(name: &str) -> &'static str {
    if name.ends_with(".mp4") {
        VIDEO_TYPE
    } else if name.ends_with(".json") {
        JSON_TYPE
    } else {
        OTHER_TYPE
    }
}

// Returns the first and the last byte to send, clipped to the piece and to MAX_BODY_SIZE, or None
// when the header is not one range that starts inside the piece.
fn parse_range(header: &str, size: u64) -> Option<(u64, u64)> {
    let end_of_piece = size.checked_sub(1)?;
    let (first, last) = match header.strip_prefix(RANGE_START)?.split_once('-')? {
        ("", suffix) => {
            let first_of_suffix = size.saturating_sub(parse_number(suffix)?);
            (first_of_suffix, end_of_piece)
        }
        (first, "") => (parse_number(first)?, end_of_piece),
        (first, last) => (parse_number(first)?, parse_number(last)?),
    };
    if first > last || first > end_of_piece {
        return None;
    }
    let longest = first.saturating_add(MAX_BODY_SIZE - 1);
    Some((first, last.min(end_of_piece).min(longest)))
}

// A number too large for u64 is past the end of every piece, and so is u64::MAX.
fn parse_number(text: &str) -> Option<u64> {
    is_digits(text).then(|| text.parse().unwrap_or(u64::MAX))
}

// The caller has limited the part to MAX_BODY_SIZE. A short read is an error, not a short answer.
fn send_part(file: &File, part: ByteRange, head: Builder) -> Response<Vec<u8>> {
    let mut body = vec![0; part.size as usize];
    match file.read_exact_at(&mut body, part.offset) {
        Ok(()) => finish(head, body),
        Err(error) => failure(
            StatusCode::INTERNAL_SERVER_ERROR,
            &format!("{READ_FAILED}: {error}"),
        ),
    }
}

pub fn failure(status: StatusCode, text: &str) -> Response<Vec<u8>> {
    finish(start(status, ERROR_TYPE), text.into())
}

fn start(status: StatusCode, content_type: &str) -> Builder {
    Response::builder()
        .status(status)
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, ANY_ORIGIN)
        .header(header::CONTENT_TYPE, content_type)
}

fn finish(head: Builder, body: Vec<u8>) -> Response<Vec<u8>> {
    head.header(header::CONTENT_LENGTH, body.len())
        .body(body)
        .expect("the header values are fixed ASCII texts and numbers")
}

#[cfg(test)]
mod tests {
    use tauri::http::HeaderName;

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

    // Checks what holds for every answer, then returns it.
    fn send(
        story: &Youstory,
        method: Method,
        path: &str,
        range: Option<&str>,
    ) -> Response<Vec<u8>> {
        let mut request = Request::builder()
            .method(method)
            .uri(format!("youstory://localhost{path}"));
        if let Some(range) = range {
            request = request.header(header::RANGE, range);
        }
        let response = answer(&request.body(Vec::new()).unwrap(), story);
        assert_eq!(value(&response, header::ACCESS_CONTROL_ALLOW_ORIGIN), "*");
        let length = response.body().len().to_string();
        assert_eq!(value(&response, header::CONTENT_LENGTH), length);
        response
    }

    fn get(story: &Youstory, path: &str, range: Option<&str>) -> Response<Vec<u8>> {
        send(story, Method::GET, path, range)
    }

    fn value(response: &Response<Vec<u8>>, name: HeaderName) -> &str {
        let found = response.headers().get(name);
        found.map_or("(none)", |found| found.to_str().unwrap())
    }

    #[test]
    fn one_range_gives_exactly_its_bytes_and_says_which() {
        let story = sample_story();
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
            let response = get(&story, path, Some(range));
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
        let story = sample_story();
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
            let response = get(&story, path, Some(range));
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
        let mut story = sample_story();
        let limit_text = numbered_text(MIB);
        for (path, content_type, text) in [
            ("/b/5a", "video/mp4", SMALL_TEXT),
            ("/b/15", "application/json", JSON_TEXT),
            ("/b/0c", "application/octet-stream", OTHER_TEXT),
            ("/b/e0", "application/json", ""),
            ("/b/11", "video/mp4", &limit_text),
        ] {
            let response = get(&story, path, None);
            assert_eq!(response.status(), 200, "{path}");
            assert!(response.body() == text.as_bytes(), "{path}");
            assert_eq!(value(&response, header::CONTENT_TYPE), content_type);
            assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
        }
        let limit_manifest = limit_text.into_bytes();
        for manifest in [story.manifest.clone(), limit_manifest] {
            story.manifest = manifest;
            for range in [None, Some("bytes=0-1")] {
                let response = get(&story, "/m/current", range);
                assert_eq!(response.status(), 200);
                assert!(*response.body() == story.manifest);
                assert_eq!(value(&response, header::CONTENT_TYPE), "application/json");
            }
        }
    }

    #[test]
    fn without_a_range_a_larger_body_is_an_error_that_asks_for_one() {
        let mut story = sample_story();
        story.manifest = vec![b' '; MIB + 1];
        for path in ["/b/1a", "/m/current"] {
            let response = get(&story, path, None);
            assert_eq!(response.status(), 400, "{path}");
            assert_eq!(response.body(), b"larger than 1 MiB: a Range is required");
        }
    }

    #[test]
    fn any_other_path_is_404() {
        let story = sample_story();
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
            assert_eq!(get(&story, path, None).status(), 404, "{path}");
        }
    }

    #[test]
    fn any_other_method_is_405() {
        let story = sample_story();
        for method in [Method::POST, Method::HEAD, Method::OPTIONS] {
            for path in ["/m/current", "/b/5a"] {
                assert_eq!(send(&story, method.clone(), path, None).status(), 405);
            }
        }
    }

    #[test]
    fn a_read_that_comes_back_short_is_500() {
        let mut story = sample_story();
        // The last piece of the file, moved one byte past the end.
        story.pieces.get_mut("1a").unwrap().range.offset += 1;
        let response = get(&story, "/b/1a", Some("bytes=-4"));
        assert_eq!(response.status(), 500);
        assert_eq!(value(&response, header::CONTENT_RANGE), "(none)");
    }
}
