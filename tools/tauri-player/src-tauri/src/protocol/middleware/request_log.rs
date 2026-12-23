// Writes one line to stderr for each request: the method, the address, the status and, when the
// answer is about a piece, the piece's name.
use axum::extract::Request;
use axum::middleware::Next;
use axum::response::Response;

/// What a handler puts into the extensions of an answer about a piece, for its line in the log.
#[derive(Clone)]
pub(in crate::protocol) struct LoggedPiece {
    /// Shown in place of the address that was asked for.
    pub(in crate::protocol) address: String,
    pub(in crate::protocol) name: String,
}

pub(in crate::protocol) async fn log_request(request: Request, next: Next) -> Response {
    let method = request.method().clone();
    let path = request.uri().path().to_owned();
    let response = next.run(request).await;
    let status = response.status().as_u16();
    match response.extensions().get::<LoggedPiece>() {
        // The name is text from the file: escaped, a line break in it cannot start a new line.
        Some(LoggedPiece { address, name }) => {
            eprintln!("{method} {address} {status} {}", name.escape_debug());
        }
        None => eprintln!("{method} {path} {status}"),
    }
    response
}
