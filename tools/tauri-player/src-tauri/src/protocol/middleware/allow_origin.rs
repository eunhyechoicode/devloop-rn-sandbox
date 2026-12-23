// Lets the page read every answer: its own address has another origin.
use axum::response::Response;
use tauri::http::{HeaderValue, header};

// Only this app's own page can reach the address, so its origin does not have to be named.
const ANY_ORIGIN: HeaderValue = HeaderValue::from_static("*");

pub(in crate::protocol) async fn allow_any_origin(mut response: Response) -> Response {
    let headers = response.headers_mut();
    headers.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, ANY_ORIGIN);
    response
}
