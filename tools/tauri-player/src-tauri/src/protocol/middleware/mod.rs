// What every request and every answer passes. protocol/mod.rs sets the order.
mod allow_origin;
mod only_get;
mod request_log;

pub(super) use allow_origin::allow_any_origin;
pub(super) use only_get::only_get;
pub(super) use request_log::{LoggedPiece, RequestLog, log_request};
