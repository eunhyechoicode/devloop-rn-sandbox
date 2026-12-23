// The player's Rust side: it answers the page's requests to the app-internal address, and opens one
// .youstory file when the page asks for it. One window, no plugins and no commands for the page.
mod digits;
mod format;
mod logging;
mod protocol;
mod story_file;
#[cfg(test)]
mod test_helpers;

use story_file::StoryFile;

// The page asks for youstory://localhost/v1/stories first (protocol/v1/stories/).
const SCHEME: &str = "youstory";

pub fn run() {
    // Kept until the app ends: dropping it ends the log.
    let _log_guard = logging::start();
    let app = protocol::app(StoryFile::chosen());
    tauri::Builder::default()
        // The synchronous registration: whoever receives a request also answers it (protocol/).
        .register_uri_scheme_protocol(SCHEME, move |_context, request| {
            protocol::answer(&app, request)
        })
        .run(tauri::generate_context!())
        .expect("error while running the Tauri application");
}
