// Which .youstory file the player can open, and the story once a request has opened it.
use std::env;
use std::ffi::{OsStr, OsString};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

use crate::format::{Youstory, open_youstory};

const FILE_VARIABLE: &str = "YOUSTORY_FILE";
// From the crate's folder: where ../../scripts/make-sample.mjs writes the sample.
const SAMPLE_FILE: &str = "../sample/sample.youstory";

pub struct StoryFile {
    path: PathBuf,
    /// Set by the first opening that succeeds, and never changed after that.
    opened: OnceLock<Youstory>,
    /// Held while the file is being opened, so that it is opened only once.
    opening: Mutex<()>,
}

impl StoryFile {
    /// The file that YOUSTORY_FILE names, or else the generated sample. It is not read here.
    pub fn chosen() -> Self {
        Self::at(choose_path(env::var_os(FILE_VARIABLE)))
    }

    pub fn at(path: PathBuf) -> Self {
        Self {
            path,
            opened: OnceLock::new(),
            opening: Mutex::new(()),
        }
    }

    /// A story that is open from the start, so that a test can change it before.
    #[cfg(test)]
    pub fn already_open(story: Youstory) -> Self {
        Self {
            opened: OnceLock::from(story),
            ..Self::at("sample.youstory".into())
        }
    }

    /// The name without the folder. None when the path does not end in one, as "/" does not.
    pub fn name(&self) -> Option<&str> {
        self.path.file_name().and_then(OsStr::to_str)
    }

    /// The story, when a request has opened it. Never waits, not even for an opening.
    pub fn opened(&self) -> Option<&Youstory> {
        self.opened.get()
    }

    /// Opens the file unless it is open already. The error says which file cannot be opened and
    /// why; the next call tries again.
    pub fn open(&self) -> Result<&Youstory, String> {
        let _opening = self.opening.lock().expect("opening a file does not panic");
        if let Some(story) = self.opened() {
            return Ok(story);
        }
        let story = open_youstory(&self.path)
            .map_err(|error| format!("cannot open {}: {error}", self.path.display()))?;
        Ok(self.opened.get_or_init(|| story))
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
    use std::fs;
    use std::thread;
    use std::time::Duration;

    use tauri::http::{Request, Response, header};

    use super::*;
    use crate::protocol::{App, answer, app};
    use crate::test_helpers::{open_file_of, sample_file, with_file};

    fn get(app: &App, path: &str) -> Response<Vec<u8>> {
        send(app, "GET", path)
    }

    fn send(app: &App, method: &str, path: &str) -> Response<Vec<u8>> {
        let request = Request::builder()
            .method(method)
            .uri(format!("youstory://localhost{path}"));
        answer(app, request.body(Vec::new()).unwrap())
    }

    // The addresses of the file at the path, then one that is always unknown.
    fn addresses_of(path: &Path) -> [String; 4] {
        let name = path.file_name().unwrap().to_str().unwrap();
        let story = format!("/v1/stories/{name}");
        let [manifest, piece] =
            ["manifest.json", "blob/71e1b2"].map(|end| format!("{story}/{end}"));
        [story, manifest, piece, "/".into()]
    }

    fn assert_opening_fails(app: &App, path: &Path, reason: &str) {
        let [story, manifest, piece, unknown] = addresses_of(path);
        // The second request tries again, and fails again.
        for _ in 0..2 {
            let response = get(app, &story);
            assert_eq!(response.status(), 500);
            let headers = response.headers();
            assert_eq!(headers[header::ACCESS_CONTROL_ALLOW_ORIGIN], "*");
            assert_eq!(headers[header::CONTENT_TYPE], "text/plain");
            let length = response.body().len().to_string();
            assert_eq!(headers[header::CONTENT_LENGTH], length.as_str());
            let text = std::str::from_utf8(response.body()).unwrap();
            assert!(text.contains(path.to_str().unwrap()), "{text}");
            assert!(text.contains(reason), "{text}");
            for (address, status) in [(&manifest, 409), (&piece, 409), (&unknown, 404)] {
                assert_eq!(get(app, address).status(), status, "{address}");
            }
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
    fn a_missing_file_answers_the_opening_request_with_the_reason() {
        // The file is removed when with_file returns.
        let path = with_file("", Path::to_path_buf);
        assert_opening_fails(&app(StoryFile::at(path.clone())), &path, "No such file");
    }

    #[test]
    fn a_broken_file_answers_with_the_reason_until_it_is_repaired() {
        with_file("not a story", |path| {
            let app = app(StoryFile::at(path.into()));
            assert_opening_fails(&app, path, "the file has 11 bytes");
            fs::write(path, sample_file()).unwrap();
            let [story, _, piece, _] = addresses_of(path);
            assert_eq!(get(&app, &story).status(), 200);
            assert_eq!(get(&app, &piece).status(), 200);
        });
    }

    #[test]
    fn a_missing_file_answers_every_other_method_like_an_opened_one() {
        let expected = with_file(sample_file(), |path| {
            let app = app(StoryFile::at(path.into()));
            let [story, manifest, ..] = addresses_of(path);
            assert_eq!(get(&app, &story).status(), 200);
            send(&app, "POST", &manifest)
        });
        assert_eq!(expected.body(), b"only GET is answered");
        let path = with_file("", Path::to_path_buf);
        let app = app(StoryFile::at(path.clone()));
        for method in ["HEAD", "POST", "OPTIONS"] {
            for address in addresses_of(&path) {
                let response = send(&app, method, &address);
                assert_eq!(response.status(), 405, "{method} {address}");
                assert_eq!(response.headers(), expected.headers());
                assert_eq!(response.body(), expected.body());
            }
        }
    }

    #[test]
    fn an_opened_file_answers_with_its_pieces_and_is_not_opened_again() {
        let (app, [story, _, piece, _], first) = with_file(sample_file(), |path| {
            let app = app(StoryFile::at(path.into()));
            let addresses = addresses_of(path);
            let first = get(&app, &addresses[0]);
            (app, addresses, first)
        });
        assert_eq!(first.status(), 200);
        // The file is gone now, so a second opening would fail.
        let again = get(&app, &story);
        assert_eq!(again.status(), 200);
        assert_eq!(again.headers(), first.headers());
        assert_eq!(again.body(), first.body());
        let response = get(&app, &piece);
        assert_eq!(response.status(), 200);
        assert_eq!(response.body(), br#"{"t":1}"#);
    }

    #[test]
    fn nothing_is_opened_before_a_request_asks_for_it() {
        with_file(sample_file(), |path| {
            let app = app(StoryFile::at(path.into()));
            assert_eq!(get(&app, "/v1/stories").status(), 200);
            let [_, manifest, ..] = addresses_of(path);
            assert_eq!(get(&app, &manifest).status(), 409);
        });
    }

    #[test]
    fn only_another_opening_waits_for_an_opening_and_it_takes_over_the_story() {
        // There is no file at this path, so a second opening of its own would fail.
        let file = StoryFile::at("missing.youstory".into());
        thread::scope(|scope| {
            let opening = file.opening.lock().unwrap();
            let second = scope.spawn(|| file.open().is_ok());
            // Time for the second one to come as far as it can.
            thread::sleep(Duration::from_millis(50));
            assert!(file.opened().is_none());
            assert!(file.opened.set(open_file_of(&[])).is_ok());
            drop(opening);
            assert!(second.join().unwrap());
        });
    }
}
