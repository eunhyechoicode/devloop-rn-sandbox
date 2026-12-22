// The JSON index: where each piece is, by name.
use std::collections::HashMap;
use std::fs::File;

use serde::Deserialize;

use super::{ByteRange, FormatError, parse_json, read_range};

const PACK_VERSION: u64 = 1;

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

// Returns where each piece is, by name; every range is inside the file.
pub(super) fn read_index(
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
