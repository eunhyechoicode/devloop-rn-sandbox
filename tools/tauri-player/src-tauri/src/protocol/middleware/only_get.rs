// Refuses every method but GET before the router sees it.
use axum::body::Body;
use axum::extract::Request;
use axum::middleware::Next;
use axum::response::Response;
use tauri::http::{Method, StatusCode};

use crate::protocol::response::failure;

const ONLY_GET: &str = "only GET is answered";

pub(in crate::protocol) async fn only_get(request: Request, next: Next) -> Response {
    if request.method() == Method::GET {
        return next.run(request).await;
    }
    failure(StatusCode::METHOD_NOT_ALLOWED, ONLY_GET).map(Body::from)
}
