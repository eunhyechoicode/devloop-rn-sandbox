// Reads where the pieces of a .youstory file are, without reading the pieces themselves: the
// header, the JSON index and manifest.json. ../../scripts/make-sample.mjs writes the format.
use std::collections::HashMap;
use std::fmt;
use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom};
use std::path::Path;

use serde::Deserialize;

const HEADER_SIZE: u64 = 4096;
const HEADER_PADDING: char = ' ';
const HEADER_NUMBER_DIGITS: usize = 12;
const FIRST_LINE: &str = "YOUSTORY/1 play";
const FIRST_LINE_START: &str = "YOUSTORY/";
const MAJOR_VERSION: &str = "1";
const INDEX_LINE_START: &str = "index ";
const PACK_VERSION: u64 = 1;
const MANIFEST_NAME: &str = "manifest.json";
// A file of another kind can have one "line" as long as the header: errors quote only its start.
const MAX_QUOTED_CHARS: usize = 60;

/// Where a run of bytes is, counted from the start of the file.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ByteRange {
    pub offset: u64,
    pub size: u64,
}

impl ByteRange {
    fn is_inside(self, file_size: u64) -> bool {
        self.offset
            .checked_add(self.size)
            .is_some_and(|end| end <= file_size)
    }
}

#[derive(Debug)]
pub struct Piece {
    /// The piece's name in the manifest's `blobs`.
    pub name: String,
    pub range: ByteRange,
}

#[derive(Debug)]
pub struct Youstory {
    /// The open file, to read the pieces from.
    pub file: File,
    /// The bytes of manifest.json.
    pub manifest: Vec<u8>,
    /// Every piece listed in the manifest's `blobs`, by its SHA-256 as written there.
    pub pieces: HashMap<String, Piece>,
}

#[derive(Debug)]
pub enum FormatError {
    WrongFirstLine {
        found: String,
    },
    UnknownMajorVersion {
        found: String,
    },
    BrokenIndexLine {
        found: String,
    },
    EntryOutsideFile {
        name: String,
        range: ByteRange,
        file_size: u64,
    },
    /// Any other way in which the file is not a well-formed .youstory file.
    Malformed(String),
    Io(io::Error),
}

impl fmt::Display for FormatError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::WrongFirstLine { found } => {
                write!(
                    formatter,
                    "wrong first line {found:?}, expected {FIRST_LINE:?}"
                )
            }
            Self::UnknownMajorVersion { found } => write!(
                formatter,
                "unknown major version {found}, expected {MAJOR_VERSION}"
            ),
            Self::BrokenIndexLine { found } => write!(
                formatter,
                "broken index line {found:?}, expected \"{INDEX_LINE_START}<offset> <length>\" \
                 with {HEADER_NUMBER_DIGITS} digits each"
            ),
            Self::EntryOutsideFile {
                name,
                range,
                file_size,
            } => write!(
                formatter,
                "index entry {name:?} points outside the file: offset {}, size {}, but the file \
                 has {file_size} bytes",
                range.offset, range.size
            ),
            Self::Malformed(reason) => write!(formatter, "malformed .youstory file: {reason}"),
            Self::Io(error) => write!(formatter, "cannot read the file: {error}"),
        }
    }
}

impl std::error::Error for FormatError {}

impl From<io::Error> for FormatError {
    fn from(error: io::Error) -> Self {
        Self::Io(error)
    }
}

#[derive(Deserialize)]
struct PackIndex {
    pack: u64,
    entries: Vec<IndexEntry>,
}

#[derive(Deserialize)]
struct IndexEntry {
    name: String,
    offset: u64,
    size: u64,
}

// The one part of the manifest that is needed here.
#[derive(Deserialize)]
struct Manifest {
    blobs: HashMap<String, Blob>,
}

#[derive(Deserialize)]
struct Blob {
    sha256: String,
    size: u64,
}

/// Reads the header, the index and manifest.json of the file, and nothing else of it.
pub fn open_youstory(path: &Path) -> Result<Youstory, FormatError> {
    let mut file = File::open(path)?;
    let file_size = file.metadata()?.len();
    let header = read_header(&mut file, file_size)?;
    check_first_line(&header)?;
    let index_range = parse_index_line(last_line(&header))?;
    let ranges = read_index(&mut file, index_range, file_size)?;
    let manifest_range = ranges
        .get(MANIFEST_NAME)
        .ok_or_else(|| FormatError::Malformed(format!("the index has no {MANIFEST_NAME}")))?;
    let manifest = read_range(&mut file, *manifest_range)?;
    let pieces = locate_blobs(&manifest, &ranges)?;
    Ok(Youstory {
        file,
        manifest,
        pieces,
    })
}

// The caller has checked the range against the file's size.
fn read_range(file: &mut File, range: ByteRange) -> io::Result<Vec<u8>> {
    let mut bytes = Vec::new();
    file.seek(SeekFrom::Start(range.offset))?;
    file.take(range.size).read_to_end(&mut bytes)?;
    Ok(bytes)
}

// Bytes that are not UTF-8 become replacement characters, so they fail the check of their line.
fn read_header(file: &mut File, file_size: u64) -> Result<String, FormatError> {
    let range = ByteRange {
        offset: 0,
        size: HEADER_SIZE,
    };
    if !range.is_inside(file_size) {
        return Err(FormatError::Malformed(format!(
            "the file has {file_size} bytes, fewer than the {HEADER_SIZE} of the header"
        )));
    }
    let bytes = read_range(file, range)?;
    Ok(String::from_utf8_lossy(&bytes).into_owned())
}

fn check_first_line(header: &str) -> Result<(), FormatError> {
    let line = header.split('\n').next().unwrap_or_default();
    if line == FIRST_LINE {
        return Ok(());
    }
    match major_version(line) {
        Some(version) if version != MAJOR_VERSION => Err(FormatError::UnknownMajorVersion {
            found: quoted_start(version),
        }),
        _ => Err(FormatError::WrongFirstLine {
            found: quoted_start(line),
        }),
    }
}

fn major_version(first_line: &str) -> Option<&str> {
    let version = first_line
        .strip_prefix(FIRST_LINE_START)?
        .split(' ')
        .next()?;
    is_digits(version).then_some(version)
}

pub fn is_digits(text: &str) -> bool {
    !text.is_empty() && text.bytes().all(|byte| byte.is_ascii_digit())
}

fn quoted_start(text: &str) -> String {
    text.chars().take(MAX_QUOTED_CHARS).collect()
}

fn last_line(header: &str) -> &str {
    let text = header.trim_end_matches(HEADER_PADDING);
    let text = text.strip_suffix('\n').unwrap_or(text);
    text.rsplit('\n').next().unwrap_or_default()
}

fn parse_index_line(line: &str) -> Result<ByteRange, FormatError> {
    line.strip_prefix(INDEX_LINE_START)
        .and_then(|numbers| numbers.split_once(' '))
        .and_then(|(offset, length)| {
            Some(ByteRange {
                offset: parse_header_number(offset)?,
                size: parse_header_number(length)?,
            })
        })
        .ok_or_else(|| FormatError::BrokenIndexLine {
            found: quoted_start(line),
        })
}

fn parse_header_number(text: &str) -> Option<u64> {
    if text.len() != HEADER_NUMBER_DIGITS || !is_digits(text) {
        return None;
    }
    text.parse().ok()
}

// Returns where each piece is, by name; every range is inside the file.
fn read_index(
    file: &mut File,
    index_range: ByteRange,
    file_size: u64,
) -> Result<HashMap<String, ByteRange>, FormatError> {
    if !index_range.is_inside(file_size) {
        return Err(FormatError::Malformed(format!(
            "the index is outside the file: offset {}, length {}, but the file has {file_size} bytes",
            index_range.offset, index_range.size
        )));
    }
    let index: PackIndex = parse_json("the index", &read_range(file, index_range)?)?;
    if index.pack != PACK_VERSION {
        return Err(FormatError::Malformed(format!(
            "the index has pack version {}, expected {PACK_VERSION}",
            index.pack
        )));
    }
    index
        .entries
        .into_iter()
        .map(|entry| checked_entry(entry, file_size))
        .collect()
}

fn checked_entry(entry: IndexEntry, file_size: u64) -> Result<(String, ByteRange), FormatError> {
    let range = ByteRange {
        offset: entry.offset,
        size: entry.size,
    };
    if range.is_inside(file_size) {
        return Ok((entry.name, range));
    }
    Err(FormatError::EntryOutsideFile {
        name: entry.name,
        range,
        file_size,
    })
}

// Decodes the text first: serde_json does not check the UTF-8 of fields that Value leaves out.
fn parse_json<'bytes, Value: Deserialize<'bytes>>(
    what: &str,
    bytes: &'bytes [u8],
) -> Result<Value, FormatError> {
    let malformed =
        |error: &dyn fmt::Display| FormatError::Malformed(format!("cannot read {what}: {error}"));
    let text = std::str::from_utf8(bytes).map_err(|error| malformed(&error))?;
    serde_json::from_str(text).map_err(|error| malformed(&error))
}

fn locate_blobs(
    manifest: &[u8],
    ranges: &HashMap<String, ByteRange>,
) -> Result<HashMap<String, Piece>, FormatError> {
    let manifest: Manifest = parse_json(MANIFEST_NAME, manifest)?;
    manifest
        .blobs
        .into_iter()
        .map(|(name, blob)| match ranges.get(&name) {
            Some(range) if range.size == blob.size => {
                let range = *range;
                Ok((blob.sha256, Piece { name, range }))
            }
            Some(range) => Err(FormatError::Malformed(format!(
                "{name:?} has size {} in {MANIFEST_NAME} but {} in the index",
                blob.size, range.size
            ))),
            None => Err(FormatError::Malformed(format!(
                "{name:?} is in {MANIFEST_NAME} but not in the index"
            ))),
        })
        .collect()
}

#[cfg(test)]
pub mod tests {
    use std::fs;
    use std::sync::atomic::{AtomicU32, Ordering};

    use serde_json::{Value, json};

    use super::*;

    pub struct SamplePiece<'text> {
        pub name: &'text str,
        pub sha256: &'text str,
        pub text: &'text str,
    }

    // The hashes are made up, as nothing verifies them. Hashes and sizes all differ, so that a
    // mix-up shows.
    const PIECES: [SamplePiece; 3] = [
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
            manifest["blobs"][piece.name] =
                json!({ "sha256": piece.sha256, "size": piece.text.len() });
        }
        manifest
    }

    fn sample_manifest() -> Value {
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
    fn index_of(manifest: &str, pieces: &[SamplePiece]) -> Value {
        let index_length = index_from(4096, manifest, pieces).to_string().len();
        let index = index_from(4096 + index_length, manifest, pieces);
        assert_eq!(index.to_string().len(), index_length);
        index
    }

    fn pack(index: &Value, manifest: &str, pieces: &[SamplePiece]) -> String {
        let index = index.to_string();
        let header = format!("YOUSTORY/1 play\nindex {:012} {:012}\n", 4096, index.len());
        let pieces: String = pieces.iter().map(|piece| piece.text).collect();
        format!("{header:<4096}{index}{manifest}{pieces}")
    }

    fn pack_with(manifest: &Value, pieces: &[SamplePiece]) -> String {
        let manifest = manifest.to_string();
        pack(&index_of(&manifest, pieces), &manifest, pieces)
    }

    pub fn sample_file() -> String {
        pack_with(&sample_manifest(), &PIECES)
    }

    pub fn open_file_of(pieces: &[SamplePiece]) -> Youstory {
        open(pack_with(&manifest_of(pieces), pieces)).unwrap()
    }

    // The sample file with one thing changed and every byte after it still in its place.
    fn sample_file_with(old: &str, new: &str) -> String {
        let file = sample_file();
        assert_eq!(file.matches(old).count(), 1, "{old}");
        assert_eq!(old.len(), new.len());
        file.replace(old, new)
    }

    fn open(bytes: impl AsRef<[u8]>) -> Result<Youstory, FormatError> {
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

    fn assert_malformed(bytes: impl AsRef<[u8]>, reason: &str) {
        let error = open(bytes).unwrap_err();
        assert!(matches!(error, FormatError::Malformed(_)), "{error:?}");
        assert!(error.to_string().contains(reason), "{error}");
    }

    #[test]
    fn a_well_formed_file_gives_the_manifest_and_every_piece_by_hash() {
        let file = sample_file();
        let story = open(&file).unwrap();
        assert_eq!(story.manifest, sample_manifest().to_string().as_bytes());
        assert_eq!(story.pieces.len(), PIECES.len());
        for piece in &PIECES {
            let expected = ByteRange {
                offset: file.find(piece.text).unwrap() as u64,
                size: piece.text.len() as u64,
            };
            let found = &story.pieces[piece.sha256];
            assert_eq!((found.name.as_str(), found.range), (piece.name, expected));
        }
    }

    #[test]
    fn a_wrong_first_line_is_its_own_error() {
        for wrong in ["YOUSTORX/1 play", "YOUSTORY/1 edit", "YOUSTORY/x play"] {
            let error = open(sample_file_with("YOUSTORY/1 play", wrong)).unwrap_err();
            assert!(
                matches!(&error, FormatError::WrongFirstLine { found } if found == wrong),
                "{error:?}"
            );
            assert_eq!(
                error.to_string(),
                format!("wrong first line {wrong:?}, expected \"YOUSTORY/1 play\"")
            );
        }
    }

    #[test]
    fn a_file_of_another_kind_has_a_wrong_first_line_quoted_in_part() {
        let error = open([0xFF; 5000]).unwrap_err();
        assert!(
            matches!(&error, FormatError::WrongFirstLine { found } if found.chars().count() == 60),
            "{error:?}"
        );
    }

    #[test]
    fn an_unknown_major_version_is_its_own_error() {
        let error = open(sample_file_with("YOUSTORY/1 play", "YOUSTORY/2 play")).unwrap_err();
        assert!(
            matches!(&error, FormatError::UnknownMajorVersion { found } if found == "2"),
            "{error:?}"
        );
        assert_eq!(error.to_string(), "unknown major version 2, expected 1");
    }

    #[test]
    fn a_broken_index_line_is_its_own_error() {
        for (old, new, found_start) in [
            ("\nindex 0", "\nindeks0", "indeks0"),
            (
                "index 000000004096",
                "index 00000000409x",
                "index 00000000409x ",
            ),
            (
                "index 000000004096",
                "index +00000004096",
                "index +00000004096 ",
            ),
            (
                "index 000000004096 0",
                "index 00000004096 00",
                "index 00000004096 00",
            ),
        ] {
            let error = open(sample_file_with(old, new)).unwrap_err();
            assert!(
                matches!(&error, FormatError::BrokenIndexLine { found } if found.starts_with(found_start)),
                "{error:?}"
            );
            assert!(
                error
                    .to_string()
                    .ends_with("expected \"index <offset> <length>\" with 12 digits each"),
                "{error}"
            );
        }
    }

    #[test]
    fn an_entry_that_points_outside_the_file_is_its_own_error() {
        let mut file = sample_file();
        let last_offset = file.find("fake-mp4-a").unwrap() as u64;
        file.pop();
        let error = open(&file).unwrap_err();
        let FormatError::EntryOutsideFile {
            name,
            range,
            file_size,
        } = &error
        else {
            panic!("{error:?}");
        };
        assert_eq!(name, "media/video/a.mp4");
        assert_eq!((range.offset, range.size), (last_offset, 10));
        assert_eq!(*file_size, last_offset + 9);
        assert_eq!(
            error.to_string(),
            format!(
                "index entry \"media/video/a.mp4\" points outside the file: offset {last_offset}, \
                 size 10, but the file has {file_size} bytes"
            )
        );
    }

    #[test]
    fn an_offset_plus_size_that_overflows_is_outside_the_file() {
        let manifest = sample_manifest().to_string();
        let mut index = index_of(&manifest, &PIECES);
        index["entries"][2]["offset"] = json!(u64::MAX);
        let error = open(pack(&index, &manifest, &PIECES)).unwrap_err();
        assert!(
            matches!(&error, FormatError::EntryOutsideFile { name, .. } if name == "timeline/1.json"),
            "{error:?}"
        );
    }

    #[test]
    fn a_file_shorter_than_the_header_is_malformed() {
        assert_malformed("", "the file has 0 bytes");
        assert_malformed(&sample_file()[..4095], "the file has 4095 bytes");
    }

    #[test]
    fn an_index_that_cannot_be_used_is_malformed() {
        for (old, new, reason) in [
            (
                "index 000000004096",
                "index 999999999999",
                "the index is outside the file",
            ),
            ("\"pack\":1", "\"pack\";1", "cannot read the index"),
            ("\"pack\":1", "\"pack\":3", "the index has pack version 3"),
            (
                "\"name\":\"manifest.json\"",
                "\"name\":\"manifest.jsox\"",
                "no manifest.json",
            ),
        ] {
            assert_malformed(sample_file_with(old, new), reason);
        }
    }

    #[test]
    fn a_manifest_that_is_not_json_is_malformed() {
        let file = sample_file_with("\"kind\":\"play\"", "\"kind\";\"play\"");
        assert_malformed(file, "cannot read manifest.json");
    }

    #[test]
    fn a_manifest_with_a_byte_that_is_not_utf8_in_its_title_is_malformed() {
        let file = sample_file();
        let title_start = file.find("Sample story").unwrap();
        let mut bytes = file.into_bytes();
        bytes[title_start] = 0xFF;
        assert_malformed(bytes, "cannot read manifest.json");
    }

    #[test]
    fn a_blob_that_the_index_does_not_confirm_is_malformed() {
        let renamed = sample_file_with("\"name\":\"story.json\"", "\"name\":\"story.jsox\"");
        assert_malformed(
            renamed,
            "\"story.json\" is in manifest.json but not in the index",
        );
        let mut manifest = sample_manifest();
        manifest["blobs"]["story.json"]["size"] = json!(15);
        assert_malformed(
            pack_with(&manifest, &PIECES),
            "\"story.json\" has size 15 in manifest.json but 14 in the index",
        );
    }
}
