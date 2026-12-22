// The player's Rust side: one window, no plugins and no commands for the page.
mod format;
mod protocol;
mod story_file;

pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running the Tauri application");
}
