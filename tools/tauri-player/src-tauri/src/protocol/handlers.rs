// The router's handlers: the answers for the manifest, for one piece and for any other address.
use std::fs::File;
use std::sync::Arc;

use axum::body::Body;
use axum::extract::State;
use tauri::http::{HeaderMap, HeaderValue, Response, StatusCode, Uri, header};

use super::range::{MAX_BODY_SIZE, parse_range};
use super::response::{
    JSON_TYPE, RANGE_UNIT, bad_range, content_type, failure, finish, send_part, start,
};
use crate::format::{ByteRange, Piece, Youstory};
use crate::story_file::StoryFile;

const PIECE_PATH_START: &str = "/b/";

const NOTHING_HERE: &str = "nothing at this address";
const RANGE_REQUIRED: &str = "larger than 1 MiB: a Range is required";

// The answer from the opened file, or the reason why it could not be opened.
pub(super) fn from_file(
    file: &StoryFile,
    answer: impl FnOnce(&Youstory) -> Response<Vec<u8>>,
) -> Response<Body> {
    let response = match file {
        Ok(story) => answer(story),
        Err(reason) => failure(StatusCode::INTERNAL_SERVER_ERROR, reason),
    };
    response.map(Body::from)
}

pub(super) async fn nothing_here(State(file): State<Arc<StoryFile>>) -> Response<Body> {
    from_file(&file, |_story| failure(StatusCode::NOT_FOUND, NOTHING_HERE))
}

// Always the whole manifest or an error: a Range is ignored, so the page never gets partial JSON.
pub(super) async fn serve_manifest(State(file): State<Arc<StoryFile>>) -> Response<Body> {
    from_file(&file, |Youstory { manifest, .. }| {
        if manifest.len() as u64 > MAX_BODY_SIZE {
            return failure(StatusCode::BAD_REQUEST, RANGE_REQUIRED);
        }
        finish(start(StatusCode::OK, JSON_TYPE), manifest.to_vec())
    })
}

// Takes the hash from the address as it was sent. axum's Path would decode escapes in it: another
// spelling of a hash would then be found, and a broken escape would get an answer of axum's own.
pub(super) async fn serve_blob(
    State(file): State<Arc<StoryFile>>,
    uri: Uri,
    headers: HeaderMap,
) -> Response<Body> {
    from_file(&file, |story| {
        let sha256 = uri.path().strip_prefix(PIECE_PATH_START);
        match sha256.and_then(|sha256| story.pieces.get(sha256)) {
            Some(piece) => send_piece(&story.file, piece, headers.get(header::RANGE)),
            None => failure(StatusCode::NOT_FOUND, NOTHING_HERE),
        }
    })
}

fn send_piece(file: &File, piece: &Piece, range: Option<&HeaderValue>) -> Response<Vec<u8>> {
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
