// Sample .youstory files for the tests of format, protocol and story_file.
use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicU32, Ordering};

use serde_json::{Value, json};

use crate::format::{FormatError, Youstory, open_youstory};

pub struct SamplePiece<'text> {
    pub name: &'text str,
    pub sha256: &'text str,
    pub text: &'text str,
}

// The hashes are made up, as nothing verifies them. Hashes and sizes all differ, so that a
// mix-up shows.
pub(crate) const PIECES: [SamplePiece; 3] = [
    SamplePiece {
        name: "story.json",
        sha256: "5707a1",
        text: r#"{"story":true}"#,
    },
    SamplePiece {
        name: "timeline/1.json",
        sha256: "71e1b2",
        text: r#"{"t":1}"#,
    },
    SamplePiece {
        name: "media/video/a.mp4",
        sha256: "a1dec3",
        text: "fake-mp4-a",
    },
];

fn manifest_of(pieces: &[SamplePiece]) -> Value {
    let mut manifest = json!({
        "format": "1.0",
        "kind": "play",
        "title": { "en": "Sample story" },
        "entry": "story.json",
        "tracks": [{ "id": "en", "kinds": ["text"], "default": true }],
        "blobs": {},
    });
    for piece in pieces {
        manifest["blobs"][piece.name] = json!({ "sha256": piece.sha256, "size": piece.text.len() });
    }
    manifest
}

pub(crate) fn sample_manifest() -> Value {
    manifest_of(&PIECES)
}

fn index_from(first_offset: usize, manifest: &str, pieces: &[SamplePiece]) -> Value {
    let mut offset = first_offset;
    let mut entries = Vec::new();
    let pieces = pieces.iter().map(|piece| (piece.name, piece.text));
    for (name, text) in [("manifest.json", manifest)].into_iter().chain(pieces) {
        entries.push(json!({ "name": name, "offset": offset, "size": text.len() }));
        offset += text.len();
    }
    json!({ "pack": 1, "entries": entries })
}

// Moving the pieces of these files behind the index gives no offset another digit, so the
// index's length does not change.
pub(crate) fn index_of(manifest: &str, pieces: &[SamplePiece]) -> Value {
    let index_length = index_from(4096, manifest, pieces).to_string().len();
    let index = index_from(4096 + index_length, manifest, pieces);
    assert_eq!(index.to_string().len(), index_length);
    index
}

pub(crate) fn pack(index: &Value, manifest: &str, pieces: &[SamplePiece]) -> String {
    let index = index.to_string();
    let header = format!("YOUSTORY/1 play\nindex {:012} {:012}\n", 4096, index.len());
    let pieces: String = pieces.iter().map(|piece| piece.text).collect();
    format!("{header:<4096}{index}{manifest}{pieces}")
}

pub(crate) fn pack_with(manifest: &Value, pieces: &[SamplePiece]) -> String {
    let manifest = manifest.to_string();
    pack(&index_of(&manifest, pieces), &manifest, pieces)
}

pub fn sample_file() -> String {
    pack_with(&sample_manifest(), &PIECES)
}

pub fn open_file_of(pieces: &[SamplePiece]) -> Youstory {
    open(pack_with(&manifest_of(pieces), pieces)).unwrap()
}

pub(crate) fn open(bytes: impl AsRef<[u8]>) -> Result<Youstory, FormatError> {
    with_file(bytes, open_youstory)
}

// Writes the bytes to a file of its own, which is removed again after use_file.
pub fn with_file<Output>(
    bytes: impl AsRef<[u8]>,
    use_file: impl FnOnce(&Path) -> Output,
) -> Output {
    static NEXT_FILE: AtomicU32 = AtomicU32::new(0);
    let number = NEXT_FILE.fetch_add(1, Ordering::Relaxed);
    let name = format!("format-test-{}-{number}.youstory", std::process::id());
    let path = std::env::temp_dir().join(name);
    fs::write(&path, bytes).unwrap();
    let result = use_file(&path);
    fs::remove_file(&path).unwrap();
    result
}

// Writes the sample to a file with this name, in a folder of its own.
pub fn with_sample_named(name: &str, use_file: impl FnOnce(&Path)) {
    with_file("", |path| {
        let folder = path.with_extension("folder");
        let file = folder.join(name);
        fs::create_dir(&folder).unwrap();
        fs::write(&file, sample_file()).unwrap();
        use_file(&file);
        fs::remove_file(&file).unwrap();
        fs::remove_dir(&folder).unwrap();
    });
}
