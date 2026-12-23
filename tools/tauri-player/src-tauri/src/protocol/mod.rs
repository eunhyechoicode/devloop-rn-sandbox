// The answers of the app-internal address: /m/current is the manifest, /b/<sha256> is one piece.
// An axum router chooses the handler. The app calls it directly: there is no server and no port.
// Each answer is made by the caller's own thread: on macOS, answering a cancelled request from
// another thread can stop the app (wry issue 1822).
mod handlers;
mod range;
mod response;
#[cfg(test)]
mod tests;

use std::sync::Arc;

use axum::Router;
use axum::body::{Body, to_bytes};
use axum::routing::get;
use futures_executor::block_on;
use tauri::http::{Method, Request, Response, StatusCode};
use tower::ServiceExt;

use crate::format::Youstory;

use handlers::{nothing_here, serve_blob, serve_manifest};
pub(crate) use response::failure;

const ONLY_GET: &str = "only GET is answered";

pub fn router(story: Youstory) -> Router {
    Router::new()
        .route("/m/current", get(serve_manifest))
        .route("/b/{sha256}", get(serve_blob))
        .fallback(nothing_here)
        .with_state(Arc::new(story))
}

pub fn answer(router: &Router, request: Request<Vec<u8>>) -> Response<Vec<u8>> {
    // Not left to the router: axum takes the text out of every answer to HEAD, and adds an Allow
    // header when a known address is asked with another method.
    if request.method() != Method::GET {
        return failure(StatusCode::METHOD_NOT_ALLOWED, ONLY_GET);
    }
    // Runs the handler on this thread and starts no task.
    block_on(async {
        let Ok(response) = router.clone().oneshot(request.map(Body::from)).await;
        let (head, body) = response.into_parts();
        let body = to_bytes(body, usize::MAX).await;
        let body = body.expect("the handlers' bodies are in memory");
        Response::from_parts(head, body.into())
    })
}
