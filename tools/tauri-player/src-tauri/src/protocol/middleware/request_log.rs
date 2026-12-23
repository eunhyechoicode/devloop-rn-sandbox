// Writes one line to stderr for each request.
use axum::extract::Request;
use axum::middleware::Next;
use axum::response::Response;

pub(in crate::protocol) async fn log_request(request: Request, next: Next) -> Response {
    let method = request.method().clone();
    let path = request.uri().path().to_owned();
    let response = next.run(request).await;
    eprintln!("{method} {path} {}", response.status().as_u16());
    response
}
