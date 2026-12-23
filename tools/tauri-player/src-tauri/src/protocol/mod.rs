// The answers of the app-internal address. Every address belongs to a version of the API, so far
// only to /v1 (v1/). An axum router chooses the handler, and every answer passes the middleware
// around it. The app calls both directly: there is no server and no port.
// Each answer is made by the caller's own thread: on macOS, answering a cancelled request from
// another thread can stop the app (wry issue 1822).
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
use futures_executor::block_on;
use tauri::http::{Request, Response, StatusCode};
use tower::util::BoxCloneSyncService;
use tower::{ServiceBuilder, ServiceExt};
use utoipa::OpenApi;
use utoipa_axum::router::OpenApiRouter;

use crate::story_file::StoryFile;

use middleware::{RequestLog, allow_any_origin, log_request, only_get};
use response::failure;

/// The router inside its middleware. Built once; each request works on a cheap copy.
pub type App = BoxCloneSyncService<Request<Body>, Response<Body>, Infallible>;

const V1: &str = "/v1";

const NOTHING_HERE: &str = "nothing at this address";

// The document takes its title and its version from the Cargo package.
#[derive(OpenApi)]
struct ApiDocument;

pub fn app(file: StoryFile) -> App {
    with_middleware(router(Arc::new(file)))
}

fn router(file: Arc<StoryFile>) -> Router {
    Router::from(api_routes())
        .fallback(nothing_here)
        .with_state(file)
}

async fn nothing_here() -> Response<Body> {
    failure(StatusCode::NOT_FOUND, NOTHING_HERE).map(Body::from)
}

// Nested while the OpenAPI document is still attached, so that it shows the paths with the version.
fn api_routes() -> OpenApiRouter<Arc<StoryFile>> {
    OpenApiRouter::with_openapi(ApiDocument::openapi()).nest(V1, v1::routes())
}

// Only debug builds have a log.
fn with_middleware(router: Router) -> App {
    with_middleware_and_log(router, cfg!(debug_assertions).then(RequestLog::chosen))
}

// A request passes the layers from the first to the last, its answer the other way round. They are
// around the router, not in it: axum takes the text out of every answer to HEAD that its router
// gives, and adds an Allow header when a known address is asked with another method.
fn with_middleware_and_log(router: Router, log: Option<RequestLog>) -> App {
    let log_layer = log.map(|log| from_fn_with_state(Arc::new(log), log_request));
    let service = ServiceBuilder::new()
        .option_layer(log_layer)
        .layer(map_response(allow_any_origin))
        .layer(from_fn(only_get))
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
