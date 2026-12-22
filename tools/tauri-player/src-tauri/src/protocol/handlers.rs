// Answers for the manifest and for one piece.
use std::fs::File;

use tauri::http::{HeaderValue, Response, StatusCode, header};

use super::range::{MAX_BODY_SIZE, parse_range};
use super::response::{
    JSON_TYPE, RANGE_UNIT, bad_range, content_type, failure, finish, send_part, start,
};
use crate::format::{ByteRange, Piece};

const RANGE_REQUIRED: &str = "larger than 1 MiB: a Range is required";

// Always the whole manifest or an error: a Range is ignored, so the page never gets partial JSON.
pub(super) fn serve_manifest(manifest: &[u8]) -> Response<Vec<u8>> {
    if manifest.len() as u64 > MAX_BODY_SIZE {
        return failure(StatusCode::BAD_REQUEST, RANGE_REQUIRED);
    }
    finish(start(StatusCode::OK, JSON_TYPE), manifest.to_vec())
}

pub(super) fn serve_blob(
    file: &File,
    piece: &Piece,
    range: Option<&HeaderValue>,
) -> Response<Vec<u8>> {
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
