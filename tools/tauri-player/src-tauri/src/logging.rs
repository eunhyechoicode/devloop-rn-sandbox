// Where the log goes: events of tracing become lines on stderr. A thread of tracing-appender writes
// them, so nothing waits for the output: when its queue is full, it drops lines.
use std::io::{self, Write};

use tracing::Subscriber;
use tracing::subscriber::set_global_default;
use tracing_appender::non_blocking::WorkerGuard;
use tracing_subscriber::EnvFilter;

/// This app's own events. TRACE has the many parts of a clip in addition.
const DEFAULT_FILTER: &str = concat!(env!("CARGO_CRATE_NAME"), "=debug");

/// Starts the log of the process, with the levels that RUST_LOG asks for. Dropping the guard writes
/// the last lines. None in release builds: they have no log.
pub fn start() -> Option<WorkerGuard> {
    if !cfg!(debug_assertions) {
        return None;
    }
    let filter = EnvFilter::try_from_default_env();
    let filter = filter.unwrap_or_else(|_| EnvFilter::new(DEFAULT_FILTER));
    let (subscriber, guard) = subscriber(io::stderr(), filter);
    set_global_default(subscriber).ok()?;
    Some(guard)
}

/// What makes the lines, and the guard of the thread that writes them to the output.
pub fn subscriber(
    output: impl Write + Send + 'static,
    filter: EnvFilter,
) -> (impl Subscriber + Send + Sync, WorkerGuard) {
    let (writer, guard) = tracing_appender::non_blocking(output);
    let subscriber = tracing_subscriber::fmt()
        .with_env_filter(filter)
        .with_writer(writer)
        .without_time()
        .with_target(false)
        .finish();
    (subscriber, guard)
}
