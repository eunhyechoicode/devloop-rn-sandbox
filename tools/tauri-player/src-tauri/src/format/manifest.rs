// The manifest: which pieces there are, by hash.
use std::collections::HashMap;

use serde::Deserialize;

use super::{ByteRange, FormatError, Piece, parse_json};

pub(super) const MANIFEST_NAME: &str = "manifest.json";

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

pub(super) fn locate_blobs(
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
