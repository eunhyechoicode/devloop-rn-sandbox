use serde_json::json;

use super::*;
use crate::test_support::{PIECES, index_of, open, pack, pack_with, sample_file, sample_manifest};

// The sample file with one thing changed and every byte after it still in its place.
fn sample_file_with(old: &str, new: &str) -> String {
    let file = sample_file();
    assert_eq!(file.matches(old).count(), 1, "{old}");
    assert_eq!(old.len(), new.len());
    file.replace(old, new)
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
