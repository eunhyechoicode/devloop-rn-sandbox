// Writes the log of the requests to stderr: the method, the address, the status and, when the
// answer is about a piece, the piece's name. The media player of the system reads a clip in many
// small parts, so the short log has a line for the first part and counts those that follow.
use std::env;
use std::ffi::OsString;
use std::io::{self, Write};
use std::sync::{Arc, Mutex, PoisonError};

use axum::extract::{Request, State};
use axum::middleware::Next;
use axum::response::Response;
use tauri::http::{StatusCode, header};

const FORM_VARIABLE: &str = "YOUSTORY_LOG";
const FULL_FORM: &str = "all";

/// What a handler puts into the extensions of an answer about a piece, for its line in the log.
#[derive(Clone)]
pub(in crate::protocol) struct LoggedPiece {
    /// Tells the pieces apart: the address is short, and one piece can have several.
    pub(in crate::protocol) id: String,
    /// Shown in place of the address that was asked for.
    pub(in crate::protocol) address: String,
    pub(in crate::protocol) name: String,
}

/// The log of one app.
pub(in crate::protocol) struct RequestLog {
    /// A line for every request, and no counting.
    is_full: bool,
    /// Set while the last line is about a part of a piece. Only the short log counts in it.
    run: Mutex<Option<PartRun>>,
}

/// Parts of one piece, directly one after the other.
struct PartRun {
    piece: LoggedPiece,
    /// How many came after the first, which has a line.
    more_parts: usize,
}

impl RequestLog {
    /// Short, or full when YOUSTORY_LOG is "all".
    pub(in crate::protocol) fn chosen() -> Self {
        Self::new(env::var_os(FORM_VARIABLE))
    }

    fn new(variable: Option<OsString>) -> Self {
        Self {
            is_full: variable.is_some_and(|value| value == FULL_FORM),
            run: Mutex::new(None),
        }
    }

    // Counts one more part of the piece that the last line is about, and writes any other line. The
    // lock is held until the text is out, so that lines and counts of several threads do not mix.
    // A lock that a panic has poisoned is taken over: the log must not stop the answers.
    fn add(&self, line: &str, part_of: Option<&LoggedPiece>) {
        let mut run = self.run.lock().unwrap_or_else(PoisonError::into_inner);
        if let (Some(run), Some(piece)) = (run.as_mut(), part_of)
            && run.piece.id == piece.id
            && !self.is_full
        {
            run.more_parts += 1;
            return;
        }
        let count_line = run.take().map(count_line).unwrap_or_default();
        *run = part_of.cloned().map(|piece| PartRun {
            piece,
            more_parts: 0,
        });
        // For the same reason not eprintln, which panics when stderr is closed.
        let _ = io::stderr().write_all(format!("{count_line}{line}\n").as_bytes());
    }
}

fn count_line(PartRun { piece, more_parts }: PartRun) -> String {
    let parts = match more_parts {
        0 => return String::new(),
        1 => "part",
        _ => "parts",
    };
    let name = piece.name.escape_debug();
    format!("    + {more_parts} more {parts} of {name}\n")
}

pub(in crate::protocol) async fn log_request(
    State(log): State<Arc<RequestLog>>,
    request: Request,
    next: Next,
) -> Response {
    let method = request.method().clone();
    let path = request.uri().path().to_owned();
    let response = next.run(request).await;
    let status = response.status().as_u16();
    let Some(piece) = response.extensions().get::<LoggedPiece>() else {
        log.add(&format!("{method} {path} {status}"), None);
        return response;
    };
    // The name is text from the file: escaped, a line break in it cannot start a new line.
    let (address, name) = (&piece.address, piece.name.escape_debug());
    let mut line = format!("{method} {address} {status} {name}");
    let is_part = response.status() == StatusCode::PARTIAL_CONTENT;
    if is_part
        && log.is_full
        && let Some(bytes) = sent_bytes(&response)
    {
        line = format!("{line} {bytes}");
    }
    log.add(&line, is_part.then_some(piece));
    response
}

// "bytes 0-7" from the Content-Range "bytes 0-7/16".
fn sent_bytes(response: &Response) -> Option<&str> {
    let content_range = response.headers().get(header::CONTENT_RANGE)?;
    let (bytes, _size) = content_range.to_str().ok()?.split_once('/')?;
    Some(bytes)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_all_gives_the_full_log() {
        assert!(RequestLog::new(Some("all".into())).is_full);
        for variable in [None, Some(""), Some("ALL"), Some("all "), Some("1")] {
            let log = RequestLog::new(variable.map(OsString::from));
            assert!(!log.is_full, "{variable:?}");
        }
    }
}
