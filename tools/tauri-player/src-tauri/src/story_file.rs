// Which .youstory file the player opens, and the answers from it. When the file cannot be opened,
// every answer is the reason, so that the page can show it.
use std::env;
use std::ffi::OsString;
use std::path::{Path, PathBuf};

use tauri::http::{Request, Response, StatusCode};

use crate::format::{Youstory, open_youstory};
use crate::protocol;

const FILE_VARIABLE: &str = "YOUSTORY_FILE";
// From the crate's folder: where ../../scripts/make-sample.mjs writes the sample.
const SAMPLE_FILE: &str = "../sample/sample.youstory";

pub struct StoryFile {
    /// The open file, or the text that says which file could not be opened and why.
    opened: Result<Youstory, String>,
}

impl StoryFile {
    /// Opens the file that YOUSTORY_FILE names, or else the generated sample.
    pub fn open_chosen() -> Self {
        Self::open(&choose_path(env::var_os(FILE_VARIABLE)))
    }

    fn open(path: &Path) -> Self {
        let opened =
            open_youstory(path).map_err(|error| format!("cannot open {}: {error}", path.display()));
        Self { opened }
    }

    pub fn answer(&self, request: &Request<Vec<u8>>) -> Response<Vec<u8>> {
        match &self.opened {
            Ok(story) => protocol::answer(request, story),
            Err(reason) => protocol::failure(StatusCode::INTERNAL_SERVER_ERROR, reason),
        }
    }
}

fn choose_path(variable: Option<OsString>) -> PathBuf {
    match variable {
        Some(path) if !path.is_empty() => path.into(),
        _ => Path::new(env!("CARGO_MANIFEST_DIR")).join(SAMPLE_FILE),
    }
}

#[cfg(test)]
mod tests {
    use tauri::http::header;

    use super::*;
    use crate::format::tests::{sample_file, with_file};

    fn get(story_file: &StoryFile, path: &str) -> Response<Vec<u8>> {
        let request = Request::builder().uri(format!("youstory://localhost{path}"));
        story_file.answer(&request.body(Vec::new()).unwrap())
    }

    fn assert_every_get_fails(story_file: &StoryFile, path: &Path, reason: &str) {
        for address in ["/m/current", "/b/71e1b2", "/"] {
            let response = get(story_file, address);
            assert_eq!(response.status(), 500, "{address}");
            let headers = response.headers();
            assert_eq!(headers[header::ACCESS_CONTROL_ALLOW_ORIGIN], "*");
            assert_eq!(headers[header::CONTENT_TYPE], "text/plain");
            let length = response.body().len().to_string();
            assert_eq!(headers[header::CONTENT_LENGTH], length.as_str());
            let text = std::str::from_utf8(response.body()).unwrap();
            assert!(text.contains(path.to_str().unwrap()), "{text}");
            assert!(text.contains(reason), "{text}");
        }
    }

    #[test]
    fn the_variable_names_the_file() {
        let path = choose_path(Some("stories/other.youstory".into()));
        assert_eq!(path, Path::new("stories/other.youstory"));
    }

    #[test]
    fn without_the_variable_or_with_an_empty_one_the_file_is_the_sample() {
        for variable in [None, Some(OsString::new())] {
            let path = choose_path(variable);
            let end = "tools/tauri-player/src-tauri/../sample/sample.youstory";
            assert!(path.ends_with(end), "{path:?}");
        }
    }

    #[test]
    fn a_missing_file_answers_every_get_with_the_reason() {
        // The file is removed when with_file returns.
        let path = with_file("", Path::to_path_buf);
        assert_every_get_fails(&StoryFile::open(&path), &path, "No such file");
    }

    #[test]
    fn a_broken_file_answers_every_get_with_the_reason() {
        let (path, story_file) = with_file("not a story", |path| {
            (path.to_path_buf(), StoryFile::open(path))
        });
        assert_every_get_fails(&story_file, &path, "the file has 11 bytes");
    }

    #[test]
    fn an_opened_file_answers_with_its_pieces() {
        let story_file = with_file(sample_file(), StoryFile::open);
        let response = get(&story_file, "/b/71e1b2");
        assert_eq!(response.status(), 200);
        assert_eq!(response.body(), br#"{"t":1}"#);
    }
}
