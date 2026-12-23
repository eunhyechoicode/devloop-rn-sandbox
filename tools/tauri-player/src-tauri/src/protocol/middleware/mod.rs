// What every request and every answer passes. protocol/mod.rs sets the order.
mod only_get;
mod request_log;

pub(super) use only_get::only_get;
pub(super) use request_log::{LoggedPiece, SentBytes, log_request};
