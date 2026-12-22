// Reads the Range of a request.
use crate::digits::is_digits;

pub(super) const MAX_BODY_SIZE: u64 = 1024 * 1024;
const RANGE_START: &str = "bytes=";

// Returns the first and the last byte to send, clipped to the piece and to MAX_BODY_SIZE, or None
// when the header is not one range that starts inside the piece.
pub(super) fn parse_range(header: &str, size: u64) -> Option<(u64, u64)> {
    let end_of_piece = size.checked_sub(1)?;
    let (first, last) = match header.strip_prefix(RANGE_START)?.split_once('-')? {
        ("", suffix) => {
            let first_of_suffix = size.saturating_sub(parse_number(suffix)?);
            (first_of_suffix, end_of_piece)
        }
        (first, "") => (parse_number(first)?, end_of_piece),
        (first, last) => (parse_number(first)?, parse_number(last)?),
    };
    if first > last || first > end_of_piece {
        return None;
    }
    let longest = first.saturating_add(MAX_BODY_SIZE - 1);
    Some((first, last.min(end_of_piece).min(longest)))
}

// A number too large for u64 is past the end of every piece, and so is u64::MAX.
fn parse_number(text: &str) -> Option<u64> {
    is_digits(text).then(|| text.parse().unwrap_or(u64::MAX))
}
