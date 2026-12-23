// Refuses every method but GET before the router sees it.
use std::sync::Arc;

use axum::body::Body;
use axum::extract::{Request, State};
use axum::middleware::Next;
use axum::response::Response;
use tauri::http::{Method, StatusCode};

use crate::protocol::V1;
use crate::protocol::handlers::from_file;
use crate::protocol::response::failure;
use crate::story_file::StoryFile;

const ONLY_GET: &str = "only GET is answered";

pub(in crate::protocol) async fn only_get(
    State(file): State<Arc<StoryFile>>,
    request: Request,
    next: Next,
) -> Response {
    if request.method() == Method::GET {
        return next.run(request).await;
    }
    let refusal = failure(StatusCode::METHOD_NOT_ALLOWED, ONLY_GET);
    if is_under_v1(request.uri().path()) {
        return refusal.map(Body::from);
    }
    // Outside the API, a file that could not be opened gives its reason to every method.
    from_file(&file, |_story| refusal)
}

fn is_under_v1(path: &str) -> bool {
    let rest = path.strip_prefix(V1);
    rest.is_some_and(|rest| rest.is_empty() || rest.starts_with('/'))
}
