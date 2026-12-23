// GET /stories and the addresses below it: the list of the files that can be opened, the opening of
// one, and the answers from the opened file: its manifest and its pieces.
use std::fs::File;
use std::sync::Arc;

use axum::Json;
use axum::body::Body;
use axum::extract::{FromRequestParts, RawPathParams, State};
use axum::response::IntoResponse;
use serde::Serialize;
use tauri::http::request::Parts;
use tauri::http::{HeaderMap, HeaderValue, Response, StatusCode, Uri, header};
use utoipa::ToSchema;

use crate::format::{ByteRange, Piece, Youstory};
use crate::protocol::middleware::LoggedPiece;
use crate::protocol::range::{MAX_BODY_SIZE, parse_range};
use crate::protocol::response::{
    JSON_TYPE, RANGE_UNIT, bad_range, content_type, failure, finish, send_part, start,
};
use crate::protocol::{NOTHING_HERE, V1};
use crate::story_file::StoryFile;

const RANGE_REQUIRED: &str = "larger than 1 MiB: a Range is required";

const LOGGED_HASH_CHARACTERS: usize = 8;

#[derive(Serialize, ToSchema)]
pub(super) struct StoryList {
    /// The names of the files, without their folders.
    stories: Vec<String>,
}

#[derive(Serialize, ToSchema)]
pub(super) struct OpenedStory {
    file: String,
    /// The address of the manifest, from the version on. The pieces are next to it, under blob/.
    manifest: String,
}

/// The file that an address names. Any name but the listed one gets the common 404: a name from an
/// address is only compared, and never used as a path.
pub(super) struct ListedFile {
    name: String,
    file: Arc<StoryFile>,
}

impl FromRequestParts<Arc<StoryFile>> for ListedFile {
    type Rejection = Response<Body>;

    async fn from_request_parts(
        parts: &mut Parts,
        file: &Arc<StoryFile>,
    ) -> Result<Self, Self::Rejection> {
        // An error when an escape in the address is not UTF-8.
        let params = RawPathParams::from_request_parts(parts, file).await;
        let is_named = |name: &&str| {
            params.is_ok_and(|params| params.iter().any(|param| param == ("file", *name)))
        };
        match file.name().filter(is_named) {
            Some(name) if !has_broken_escape(parts.uri.path()) => Ok(Self {
                name: name.into(),
                file: file.clone(),
            }),
            _ => Err(failure(StatusCode::NOT_FOUND, NOTHING_HERE).map(Body::from)),
        }
    }
}

impl ListedFile {
    fn address(&self) -> String {
        format!("{V1}/stories/{}", escape(&self.name))
    }

    // The answer from the opened file, or a text that says how to open it.
    fn answer(&self, answer: impl FnOnce(&Youstory) -> Response<Vec<u8>>) -> Response<Body> {
        let response = match self.file.opened() {
            Some(story) => answer(story),
            None => {
                let text = format!("not open yet: open it first with GET {}", self.address());
                failure(StatusCode::CONFLICT, &text)
            }
        };
        response.map(Body::from)
    }
}

// A % without two hexadecimal digits after it, which axum leaves in the name as it is.
fn has_broken_escape(path: &str) -> bool {
    let mut after_percent = path.split('%').skip(1).map(str::as_bytes);
    after_percent
        .any(|text| !matches!(text, [a, b, ..] if a.is_ascii_hexdigit() && b.is_ascii_hexdigit()))
}

// Escapes everything that could mean something else in an address.
fn escape(name: &str) -> String {
    let escape_byte = |byte: u8| match byte {
        b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'.' | b'_' | b'~' => {
            char::from(byte).to_string()
        }
        _ => format!("%{byte:02X}"),
    };
    name.bytes().map(escape_byte).collect()
}

/// The files that can be opened.
#[utoipa::path(
    get,
    path = "/stories",
    responses((status = OK, body = StoryList, description = "One name, or none")),
)]
pub(super) async fn list_stories(State(file): State<Arc<StoryFile>>) -> Json<StoryList> {
    let stories = file.name().into_iter().map(String::from).collect();
    Json(StoryList { stories })
}

/// Opens a file, unless it is open already.
#[utoipa::path(
    get,
    path = "/stories/{file}",
    params(("file" = String, Path, description = "A name from the list")),
    responses(
        (status = OK, body = OpenedStory, description = "The file is open"),
        (status = NOT_FOUND, body = String, description = "Not a name from the list"),
        (status = INTERNAL_SERVER_ERROR, body = String, description = "Why it cannot be opened"),
    ),
)]
pub(super) async fn open_story(listed: ListedFile) -> Response<Body> {
    if let Err(reason) = listed.file.open() {
        return failure(StatusCode::INTERNAL_SERVER_ERROR, &reason).map(Body::from);
    }
    let manifest = format!("{}/manifest.json", listed.address());
    let file = listed.name;
    Json(OpenedStory { file, manifest }).into_response()
}

/// The manifest of the opened file.
// Always the whole manifest or an error: a Range is ignored, so the page never gets partial JSON.
#[utoipa::path(
    get,
    path = "/stories/{file}/manifest.json",
    params(("file" = String, Path, description = "A name from the list")),
    responses(
        (status = OK, body = Object, description = "The file's own manifest.json"),
        (status = BAD_REQUEST, body = String, description = "It is larger than 1 MiB"),
        (status = NOT_FOUND, body = String, description = "Not a name from the list"),
        (status = CONFLICT, body = String, description = "The file is not open yet"),
    ),
)]
pub(super) async fn serve_manifest(listed: ListedFile) -> Response<Body> {
    listed.answer(|Youstory { manifest, .. }| {
        if manifest.len() as u64 > MAX_BODY_SIZE {
            return failure(StatusCode::BAD_REQUEST, RANGE_REQUIRED);
        }
        finish(start(StatusCode::OK, JSON_TYPE), manifest.to_vec())
    })
}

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
        let logged = logged_piece(folder, sha256, piece);
        response.extensions_mut().insert(logged);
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
        .header(header::CONTENT_RANGE, content_range);
    let part = ByteRange {
        offset: offset + first,
        size: last - first + 1,
    };
    send_part(file, part, head)
}
