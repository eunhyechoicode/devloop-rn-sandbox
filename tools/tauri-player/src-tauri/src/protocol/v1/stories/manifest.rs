// The manifest of the opened file.
use axum::body::Body;
use tauri::http::{Response, StatusCode};

use super::listed_file::ListedFile;
use crate::format::Youstory;
use crate::protocol::range::MAX_BODY_SIZE;
use crate::protocol::response::{JSON_TYPE, failure, finish, start};

const TOO_LARGE: &str = "the manifest is larger than 1 MiB";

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
            return failure(StatusCode::BAD_REQUEST, TOO_LARGE);
        }
        finish(start(StatusCode::OK, JSON_TYPE), manifest.to_vec())
    })
}
