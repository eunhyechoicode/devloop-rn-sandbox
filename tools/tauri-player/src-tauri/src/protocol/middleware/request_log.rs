// Writes the log of the requests to stderr: the method, the address, the status and, when the
// answer is about a piece, the piece's name. The media player of the system reads a clip in many
// small parts, so the short log has a line for the first part and counts those that follow.
use std::env;
use std::ffi::OsString;
use std::io::{self, Write};
use std::sync::Arc;
use std::sync::mpsc::{Receiver, Sender, channel};
use std::thread::{self, JoinHandle};

use axum::extract::{Request, State};
use axum::middleware::Next;
use axum::response::Response;
use tauri::http::{HeaderValue, Method, StatusCode, header};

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

/// The log of one app: a queue, and one thread that writes what comes out of it. So no request waits
/// for the output.
pub(in crate::protocol) struct RequestLog {
    /// Set until the log is dropped.
    queue: Option<Sender<Entry>>,
    /// None when the thread could not be started: then there is no log.
    writer: Option<JoinHandle<()>>,
}

/// What the writer has to know about one request.
struct Entry {
    method: Method,
    path: String,
    status: StatusCode,
    piece: Option<LoggedPiece>,
    content_range: Option<HeaderValue>,
}

/// Parts of one piece, directly one after the other.
struct PartRun {
    piece: LoggedPiece,
    /// How many came after the first, which has a line.
    more_parts: usize,
}

impl RequestLog {
    /// To stderr: short, or full when YOUSTORY_LOG is "all".
    pub(in crate::protocol) fn chosen() -> Self {
        Self::start(asks_for_full(env::var_os(FORM_VARIABLE)), io::stderr())
    }

    pub(in crate::protocol) fn start(is_full: bool, output: impl Write + Send + 'static) -> Self {
        let (queue, entries) = channel();
        let writer = thread::Builder::new().spawn(move || write_log(entries, is_full, output));
        Self {
            queue: Some(queue),
            writer: writer.ok(),
        }
    }

    // Does not wait. Without a writer the entry is lost: the log must not stop the answers.
    fn add(&self, entry: Entry) {
        if let Some(queue) = &self.queue {
            let _ = queue.send(entry);
        }
    }
}

impl Drop for RequestLog {
    // The writer ends when the queue is closed and empty, so the queue has to be closed first.
    fn drop(&mut self) {
        self.queue = None;
        if let Some(writer) = self.writer.take() {
            let _ = writer.join();
        }
    }
}

impl Entry {
    fn is_part(&self) -> bool {
        self.piece.is_some() && self.status == StatusCode::PARTIAL_CONTENT
    }

    fn line(&self, is_full: bool) -> String {
        let (method, status) = (&self.method, self.status.as_u16());
        let Some(piece) = &self.piece else {
            return format!("{method} {} {status}", self.path);
        };
        // The name is text from the file: escaped, a line break in it cannot start a new line.
        let (address, name) = (&piece.address, piece.name.escape_debug());
        let line = format!("{method} {address} {status} {name}");
        match self.sent_bytes() {
            Some(bytes) if is_full && self.is_part() => format!("{line} {bytes}"),
            _ => line,
        }
    }

    // "bytes 0-7" from the Content-Range "bytes 0-7/16".
    fn sent_bytes(&self) -> Option<&str> {
        let content_range = self.content_range.as_ref()?.to_str().ok()?;
        let (bytes, _size) = content_range.split_once('/')?;
        Some(bytes)
    }
}

pub(in crate::protocol) async fn log_request(
    State(log): State<Arc<RequestLog>>,
    request: Request,
    next: Next,
) -> Response {
    let method = request.method().clone();
    let path = request.uri().path().to_owned();
    let response = next.run(request).await;
    log.add(Entry {
        method,
        path,
        status: response.status(),
        piece: response.extensions().get().cloned(),
        content_range: response.headers().get(header::CONTENT_RANGE).cloned(),
    });
    response
}

fn asks_for_full(variable: Option<OsString>) -> bool {
    variable.is_some_and(|value| value == FULL_FORM)
}

// The writer's thread, until the queue is closed and empty. In the short log a part of the piece that
// the last line is about is only counted. A line that cannot be written is lost.
fn write_log(entries: Receiver<Entry>, is_full: bool, mut output: impl Write) {
    let mut run: Option<PartRun> = None;
    for entry in entries {
        let is_counted = entry.is_part() && !is_full;
        if let (Some(run), Some(piece)) = (&mut run, &entry.piece)
            && is_counted
            && run.piece.id == piece.id
        {
            run.more_parts += 1;
            continue;
        }
        let count_line = run.map(count_line).unwrap_or_default();
        let line = entry.line(is_full);
        let _ = output.write_all(format!("{count_line}{line}\n").as_bytes());
        let piece = entry.piece.filter(|_| is_counted);
        run = piece.map(|piece| PartRun {
            piece,
            more_parts: 0,
        });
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_all_gives_the_full_log() {
        assert!(asks_for_full(Some("all".into())));
        for variable in [None, Some(""), Some("ALL"), Some("all "), Some("1")] {
            let is_full = asks_for_full(variable.map(OsString::from));
            assert!(!is_full, "{variable:?}");
        }
    }
}
