// GET /stories and the addresses below it: the list of the files that can be opened, the opening of
// one, and the answers from the opened file: its manifest and its pieces.
mod list;
mod listed_file;
mod manifest;
mod pieces;

use std::sync::Arc;

use utoipa_axum::router::OpenApiRouter;
use utoipa_axum::routes;

use crate::story_file::StoryFile;

pub(super) fn routes() -> OpenApiRouter<Arc<StoryFile>> {
    OpenApiRouter::new()
        .routes(routes!(list::list_stories))
        .routes(routes!(list::open_story))
        .routes(routes!(manifest::serve_manifest))
        .routes(routes!(pieces::serve_blob))
}
