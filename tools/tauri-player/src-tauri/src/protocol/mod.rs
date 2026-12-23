// The answers of the app-internal address: /m/current is the manifest, /b/<sha256> is one piece, and
// /v1 is version 1 of the API. An axum router chooses the handler, and every answer passes the
// middleware around it. The app calls both directly: there is no server and no port.
// Each answer is made by the caller's own thread: on macOS, answering a cancelled request from
// another thread can stop the app (wry issue 1822).
mod handlers;
mod middleware;
mod range;
mod response;
#[cfg(test)]
mod tests;
mod v1;

use std::convert::Infallible;
use std::sync::Arc;

use axum::Router;
use axum::body::{Body, to_bytes};
use axum::middleware::{from_fn, from_fn_with_state, map_response};
use axum::routing::get;
use futures_executor::block_on;
use tauri::http::{Request, Response};
use tower::util::BoxCloneSyncService;
use tower::{ServiceBuilder, ServiceExt};
use utoipa::OpenApi;
use utoipa_axum::router::OpenApiRouter;

use crate::story_file::StoryFile;

use handlers::{nothing_here, serve_blob, serve_manifest};
use middleware::{allow_any_origin, log_request, only_get};

/// The router inside its middleware. Built once; each request works on a cheap copy.
pub type App = BoxCloneSyncService<Request<Body>, Response<Body>, Infallible>;

const V1: &str = "/v1";

// The document takes its title and its version from the Cargo package.
#[derive(OpenApi)]
struct ApiDocument;

pub fn app(file: StoryFile) -> App {
    let file = Arc::new(file);
    with_middleware(router(file.clone()), file)
}

fn router(file: Arc<StoryFile>) -> Router {
    file_routes()
        .merge(api_routes())
        .fallback(nothing_here)
        .with_state(file)
}

fn file_routes() -> Router<Arc<StoryFile>> {
    Router::new()
        .route("/m/current", get(serve_manifest))
        .route("/b/{sha256}", get(serve_blob))
}

// Nested while the OpenAPI document is still attached, so that it shows the paths with the version.
fn api_routes() -> OpenApiRouter<Arc<StoryFile>> {
    OpenApiRouter::with_openapi(ApiDocument::openapi()).nest(V1, v1::routes())
}

// A request passes the layers from the first to the last, its answer the other way round. They are
// around the router, not in it: axum takes the text out of every answer to HEAD that its router
// gives, and adds an Allow header when a known address is asked with another method.
fn with_middleware(router: Router, file: Arc<StoryFile>) -> App {
    let service = ServiceBuilder::new()
        .option_layer(cfg!(debug_assertions).then(|| from_fn(log_request)))
        .layer(map_response(allow_any_origin))
        .layer(from_fn_with_state(file, only_get))
        .service(router);
    BoxCloneSyncService::new(service)
}

pub fn answer(app: &App, request: Request<Vec<u8>>) -> Response<Vec<u8>> {
    // Runs the middleware and the handler on this thread and starts no task.
    block_on(async {
        let Ok(response) = app.clone().oneshot(request.map(Body::from)).await;
        let (head, body) = response.into_parts();
        let body = to_bytes(body, usize::MAX).await;
        let body = body.expect("the handlers' bodies are in memory");
        Response::from_parts(head, body.into())
    })
}
