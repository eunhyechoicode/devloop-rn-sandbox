// GET /app: which app this is.
use axum::Json;
use serde::Serialize;
use utoipa::ToSchema;

#[derive(Serialize, ToSchema)]
pub(super) struct AppInfo {
    name: &'static str,
    version: &'static str,
}

/// The app's name and version.
#[utoipa::path(get, path = "/app", responses((status = OK, body = AppInfo)))]
pub(super) async fn describe_app() -> Json<AppInfo> {
    Json(AppInfo {
        name: env!("CARGO_PKG_NAME"),
        version: env!("CARGO_PKG_VERSION"),
    })
}
