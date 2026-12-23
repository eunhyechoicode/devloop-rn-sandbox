// The pieces of the opened file, and what the log says about them.
use std::fs::File;

use axum::body::Body;
use tauri::http::{HeaderMap, HeaderValue, Response, StatusCode, Uri, header};

use super::listed_file::ListedFile;
use crate::format::{ByteRange, Piece};
use crate::protocol::middleware::{LoggedPiece, SentBytes};
use crate::protocol::range::{MAX_BODY_SIZE, parse_range};
use crate::protocol::response::{RANGE_UNIT, bad_range, content_type, failure, send_part, start};
use crate::protocol::{NOTHING_HERE, V1};

pub(super) const RANGE_REQUIRED: &str = "larger than 1 MiB: a Range is required";

const LOGGED_HASH_CHARACTERS: usize = 8;

/// One piece of the opened file, whole or the part that a Range asks for.
// Takes the hash from the address as it was sent, not from the decoded parameter: another spelling
// of a hash would then be found.
#[utoipa::path(
    get,
    path = "/stories/{file}/blob/{sha256}",
    params(
        ("file" = String, Path, description = "A name from the list"),
        ("sha256" = String, Path, description = "The piece's SHA-256 in the manifest"),
    ),
    responses(
        (status = OK, content(("application/octet-stream")), description = "The whole piece"),
        (
            status = PARTIAL_CONTENT,
            content(("application/octet-stream")),
            description = "At most 1 MiB of the Range",
        ),
        (status = BAD_REQUEST, body = String, description = "Larger than 1 MiB, without a Range"),
        (status = NOT_FOUND, body = String, description = "No such name or piece"),
        (status = CONFLICT, body = String, description = "The file is not open yet"),
        (status = RANGE_NOT_SATISFIABLE, body = String, description = "Not one range in the piece"),
        (status = INTERNAL_SERVER_ERROR, body = String, description = "The piece cannot be read"),
    ),
)]
pub(super) async fn serve_blob(listed: ListedFile, uri: Uri, headers: HeaderMap) -> Response<Body> {
    listed.answer(|story| {
        let (folder, sha256) = uri.path().rsplit_once('/').unwrap_or_default();
        let Some(piece) = story.pieces.get(sha256) else {
            return failure(StatusCode::NOT_FOUND, NOTHING_HERE);
        };
        let mut response = send_piece(&story.file, piece, headers.get(header::RANGE));
        // Only debug builds have a log.
        if cfg!(debug_assertions) {
            let logged = logged_piece(folder, sha256, piece);
            response.extensions_mut().insert(logged);
        }
        response
    })
}

// The address as it was asked for, but with a short hash. The router took the version off the path.
fn logged_piece(folder: &str, sha256: &str, piece: &Piece) -> LoggedPiece {
    let short_hash: String = sha256.chars().take(LOGGED_HASH_CHARACTERS).collect();
    LoggedPiece {
        address: format!("{V1}{folder}/{short_hash}"),
        name: piece.name.clone(),
    }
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
        .header(header::CONTENT_RANGE, content_range)
        .extension(SentBytes(first, last));
    let part = ByteRange {
        offset: offset + first,
        size: last - first + 1,
    };
    send_part(file, part, head)
}
