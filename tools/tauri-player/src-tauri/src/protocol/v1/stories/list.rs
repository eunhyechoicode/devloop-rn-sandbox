// The list of the files that can be opened, and the opening of one.
use std::sync::Arc;

use axum::Json;
use axum::body::Body;
use axum::extract::State;
use axum::response::IntoResponse;
use serde::Serialize;
use tauri::http::{Response, StatusCode};
use utoipa::ToSchema;

use super::listed_file::ListedFile;
use crate::protocol::response::failure;
use crate::story_file::StoryFile;

#[derive(Serialize, ToSchema)]
pub(super) struct StoryList {
    /// The names of the files, without their folders.
    stories: Vec<String>,
}

#[derive(Serialize, ToSchema)]
pub(super) struct OpenedStory {
    file: String,
    /// The address of the manifest, from the version on. The pieces are next to it, under blob/.
    manifest: String,
}

/// The files that can be opened.
#[utoipa::path(
    get,
    path = "/stories",
    responses((status = OK, body = StoryList, description = "One name, or none")),
)]
pub(super) async fn list_stories(State(file): State<Arc<StoryFile>>) -> Json<StoryList> {
    let stories = file.name().into_iter().map(String::from).collect();
    Json(StoryList { stories })
}

/// Opens a file, unless it is open already.
#[utoipa::path(
    get,
    path = "/stories/{file}",
    params(("file" = String, Path, description = "A name from the list")),
    responses(
        (status = OK, body = OpenedStory, description = "The file is open"),
        (status = NOT_FOUND, body = String, description = "Not a name from the list"),
        (status = INTERNAL_SERVER_ERROR, body = String, description = "Why it cannot be opened"),
    ),
)]
pub(super) async fn open_story(listed: ListedFile) -> Response<Body> {
    if let Err(reason) = listed.file.open() {
        return failure(StatusCode::INTERNAL_SERVER_ERROR, &reason).map(Body::from);
    }
    let manifest = format!("{}/manifest.json", listed.address());
    let file = listed.name;
    Json(OpenedStory { file, manifest }).into_response()
}
