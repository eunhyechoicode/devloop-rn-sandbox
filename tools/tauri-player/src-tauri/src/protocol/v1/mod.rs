// Version 1 of the API. The router above adds the version to the addresses, so the paths in this
// folder are written without it.
mod app;
mod stories;

use std::sync::Arc;

use utoipa_axum::router::OpenApiRouter;
use utoipa_axum::routes;

use crate::story_file::StoryFile;

pub(super) fn routes() -> OpenApiRouter<Arc<StoryFile>> {
    OpenApiRouter::new()
        .routes(routes!(app::describe_app))
        .routes(routes!(stories::list_stories))
        .routes(routes!(stories::open_story))
        .routes(routes!(stories::serve_manifest))
        .routes(routes!(stories::serve_blob))
}
