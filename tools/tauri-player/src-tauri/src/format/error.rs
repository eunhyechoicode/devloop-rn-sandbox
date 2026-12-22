// The ways in which a file cannot be read as a .youstory file.
use std::fmt;
use std::io;

use super::ByteRange;
use super::header::{FIRST_LINE, HEADER_NUMBER_DIGITS, INDEX_LINE_START, MAJOR_VERSION};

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
