// Builds the answers: their status, headers and body.
use std::fs::File;
use std::os::unix::fs::FileExt;

use tauri::http::response::Builder;
use tauri::http::{Response, StatusCode, header};

use crate::format::ByteRange;

pub(super) const RANGE_UNIT: &str = "bytes";
// Only this app's own page can reach the address, so its origin does not have to be named.
const ANY_ORIGIN: &str = "*";

const VIDEO_TYPE: &str = "video/mp4";
pub(super) const JSON_TYPE: &str = "application/json";
const OTHER_TYPE: &str = "application/octet-stream";
const ERROR_TYPE: &str = "text/plain";

const BAD_RANGE: &str = "not one range inside the piece";
const READ_FAILED: &str = "cannot read the piece";

pub(super) fn bad_range(size: u64) -> Response<Vec<u8>> {
    let head = start(StatusCode::RANGE_NOT_SATISFIABLE, ERROR_TYPE)
        .header(header::CONTENT_RANGE, format!("{RANGE_UNIT} */{size}"));
    finish(head, BAD_RANGE.into())
}

pub(super) fn content_type(name: &str) -> &'static str {
    if name.ends_with(".mp4") {
        VIDEO_TYPE
    } else if name.ends_with(".json") {
        JSON_TYPE
    } else {
        OTHER_TYPE
    }
}

// The caller has limited the part to MAX_BODY_SIZE. A short read is an error, not a short answer.
pub(super) fn send_part(file: &File, part: ByteRange, head: Builder) -> Response<Vec<u8>> {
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

pub(super) fn start(status: StatusCode, content_type: &str) -> Builder {
    Response::builder()
        .status(status)
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, ANY_ORIGIN)
        .header(header::CONTENT_TYPE, content_type)
}

pub(super) fn finish(head: Builder, body: Vec<u8>) -> Response<Vec<u8>> {
    head.header(header::CONTENT_LENGTH, body.len())
        .body(body)
        .expect("the header values are fixed ASCII texts and numbers")
}
