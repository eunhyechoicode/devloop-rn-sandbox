// The header: its first line, and the line that says where the index is.
use std::fs::File;

use super::{ByteRange, FormatError, read_range};
use crate::digits::is_digits;

const HEADER_SIZE: u64 = 4096;
const HEADER_PADDING: char = ' ';
pub(super) const HEADER_NUMBER_DIGITS: usize = 12;
pub(super) const FIRST_LINE: &str = "YOUSTORY/1 play";
const FIRST_LINE_START: &str = "YOUSTORY/";
pub(super) const MAJOR_VERSION: &str = "1";
pub(super) const INDEX_LINE_START: &str = "index ";
// A file of another kind can have one "line" as long as the header: errors quote only its start.
const MAX_QUOTED_CHARS: usize = 60;

// Bytes that are not UTF-8 become replacement characters, so they fail the check of their line.
pub(super) fn read_header(file: &mut File, file_size: u64) -> Result<String, FormatError> {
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

pub(super) fn check_first_line(header: &str) -> Result<(), FormatError> {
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

fn quoted_start(text: &str) -> String {
    text.chars().take(MAX_QUOTED_CHARS).collect()
}

pub(super) fn last_line(header: &str) -> &str {
    let text = header.trim_end_matches(HEADER_PADDING);
    let text = text.strip_suffix('\n').unwrap_or(text);
    text.rsplit('\n').next().unwrap_or_default()
}

pub(super) fn parse_index_line(line: &str) -> Result<ByteRange, FormatError> {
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
