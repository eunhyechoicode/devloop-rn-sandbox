// Makes one event for each request: the method, the address, the status and, when the answer is
// about a piece, the piece's name and the bytes of a part. ../../logging.rs makes lines of them.
// The media player of the system reads a clip in many small parts: those after the first are TRACE.
use axum::extract::Request;
use axum::middleware::Next;
use axum::response::Response;
use tracing::{debug, trace};

/// What a handler puts into the extensions of an answer about a piece, for its line in the log.
#[derive(Clone)]
pub(in crate::protocol) struct LoggedPiece {
    /// Shown in place of the address that was asked for.
    pub(in crate::protocol) address: String,
    pub(in crate::protocol) name: String,
}

/// The first and the last byte of a part, in the extensions of its answer.
#[derive(Clone)]
pub(in crate::protocol) struct SentBytes(pub u64, pub u64);

pub(in crate::protocol) async fn log_request(request: Request, next: Next) -> Response {
    let method = request.method().clone();
    let path = request.uri().path().to_owned();
    let response = next.run(request).await;
    let status = response.status().as_u16();
    let Some(LoggedPiece { address, name }) = response.extensions().get() else {
        debug!("{method} {path} {status}");
        return response;
    };
    // The name is text from the file: escaped, a line break in it cannot start a new line.
    let name = name.escape_debug();
    match response.extensions().get() {
        Some(SentBytes(0, last)) => debug!("{method} {address} {status} {name} bytes 0-{last}"),
        Some(SentBytes(first, last)) => {
            trace!("{method} {address} {status} {name} bytes {first}-{last}")
        }
        None => debug!("{method} {address} {status} {name}"),
    }
    response
}
