// The player's Rust side: it opens one .youstory file at start and answers the page's requests to
// the app-internal address from it. One window, no plugins and no commands for the page.
mod digits;
mod format;
mod protocol;
mod story_file;
#[cfg(test)]
mod test_helpers;

// The page asks for youstory://localhost/m/current and youstory://localhost/b/<sha256>.
const SCHEME: &str = "youstory";

pub fn run() {
    let app = protocol::app(story_file::open_chosen());
    tauri::Builder::default()
        // The synchronous registration: whoever receives a request also answers it (protocol/).
        .register_uri_scheme_protocol(SCHEME, move |_context, request| {
            protocol::answer(&app, request)
        })
        .run(tauri::generate_context!())
        .expect("error while running the Tauri application");
}
