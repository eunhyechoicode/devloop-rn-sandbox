// The file that an address names, and the escaping of its name in an address.
use std::sync::Arc;

use axum::body::Body;
use axum::extract::{FromRequestParts, RawPathParams};
use tauri::http::request::Parts;
use tauri::http::{Response, StatusCode};

use crate::format::Youstory;
use crate::protocol::response::failure;
use crate::protocol::{NOTHING_HERE, V1};
use crate::story_file::StoryFile;

/// The file that an address names. Any name but the listed one gets the common 404: a name from an
/// address is only compared, and never used as a path.
pub(super) struct ListedFile {
    pub(super) name: String,
    pub(super) file: Arc<StoryFile>,
}

impl FromRequestParts<Arc<StoryFile>> for ListedFile {
    type Rejection = Response<Body>;

    async fn from_request_parts(
        parts: &mut Parts,
        file: &Arc<StoryFile>,
    ) -> Result<Self, Self::Rejection> {
        // An error when an escape in the address is not UTF-8.
        let params = RawPathParams::from_request_parts(parts, file).await;
        let is_named = |name: &&str| {
            params.is_ok_and(|params| params.iter().any(|param| param == ("file", *name)))
        };
        match file.name().filter(is_named) {
            Some(name) if !has_broken_escape(parts.uri.path()) => Ok(Self {
                name: name.into(),
                file: file.clone(),
            }),
            _ => Err(failure(StatusCode::NOT_FOUND, NOTHING_HERE).map(Body::from)),
        }
    }
}

impl ListedFile {
    pub(super) fn address(&self) -> String {
        format!("{V1}/stories/{}", escape(&self.name))
    }

    // The answer from the opened file, or a text that says how to open it.
    pub(super) fn answer(
        &self,
        answer: impl FnOnce(&Youstory) -> Response<Vec<u8>>,
    ) -> Response<Body> {
        let response = match self.file.opened() {
            Some(story) => answer(story),
            None => {
                let text = format!("not open yet: open it first with GET {}", self.address());
                failure(StatusCode::CONFLICT, &text)
            }
        };
        response.map(Body::from)
    }
}

// A % without two hexadecimal digits after it, which axum leaves in the name as it is.
fn has_broken_escape(path: &str) -> bool {
    let mut after_percent = path.split('%').skip(1).map(str::as_bytes);
    after_percent.any(|text| {
        !matches!(text, [high, low, ..]
            if high.is_ascii_hexdigit() && low.is_ascii_hexdigit())
    })
}

// Escapes everything that could mean something else in an address.
fn escape(name: &str) -> String {
    let escape_byte = |byte: u8| match byte {
        b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'.' | b'_' | b'~' => {
            char::from(byte).to_string()
        }
        _ => format!("%{byte:02X}"),
    };
    name.bytes().map(escape_byte).collect()
}
