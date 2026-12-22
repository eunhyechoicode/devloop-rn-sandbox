// The answers of the app-internal address: /m/current is the manifest, /b/<sha256> is one piece.
// Each answer is made by the caller's own thread: on macOS, answering a cancelled request from
// another thread can stop the app (wry issue 1822).
mod handlers;
mod range;
mod response;
#[cfg(test)]
mod tests;

use tauri::http::{Method, Request, Response, StatusCode, header};

use crate::format::Youstory;

use handlers::{serve_blob, serve_manifest};
pub(crate) use response::failure;

const MANIFEST_PATH: &str = "/m/current";
const PIECE_PATH_START: &str = "/b/";

const ONLY_GET: &str = "only GET is answered";
const NOTHING_HERE: &str = "nothing at this address";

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
