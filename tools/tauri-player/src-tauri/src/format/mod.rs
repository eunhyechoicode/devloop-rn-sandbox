// Reads where the pieces of a .youstory file are, without reading the pieces themselves: the
// header, the JSON index and manifest.json. ../../../scripts/make-sample.mjs writes the format.
mod error;
mod header;
mod index;
mod manifest;
#[cfg(test)]
mod tests;

use std::collections::HashMap;
use std::fmt;
use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom};
use std::path::Path;

use serde::Deserialize;

pub(crate) use error::FormatError;
use header::{check_first_line, last_line, parse_index_line, read_header};
use index::read_index;
use manifest::{MANIFEST_NAME, locate_blobs};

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
