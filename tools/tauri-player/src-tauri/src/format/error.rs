// The ways in which a file cannot be read as a .youstory file.
use std::io;

use thiserror::Error;

use super::ByteRange;
use super::header::{FIRST_LINE, HEADER_NUMBER_DIGITS, INDEX_LINE_START, MAJOR_VERSION};

#[derive(Debug, Error)]
pub enum FormatError {
    #[error("wrong first line {found:?}, expected {FIRST_LINE:?}")]
    WrongFirstLine { found: String },
    #[error("unknown major version {found}, expected {MAJOR_VERSION}")]
    UnknownMajorVersion { found: String },
    #[error(
        "broken index line {found:?}, expected \"{INDEX_LINE_START}<offset> <length>\" with \
         {HEADER_NUMBER_DIGITS} digits each"
    )]
    BrokenIndexLine { found: String },
    #[error(
        "index entry {name:?} points outside the file: offset {}, size {}, but the file has \
         {file_size} bytes", range.offset, range.size
    )]
    EntryOutsideFile {
        name: String,
        range: ByteRange,
        file_size: u64,
    },
    /// Any other way in which the file is not a well-formed .youstory file.
    #[error("malformed .youstory file: {0}")]
    Malformed(String),
    #[error("cannot read the file: {0}")]
    Io(#[from] io::Error),
}
