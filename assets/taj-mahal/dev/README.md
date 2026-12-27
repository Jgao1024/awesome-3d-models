# Optional local compact export

The repository's pinned Three.js exporter generates standard uncompressed model.glb.
The final delivery uses KHR_draco_mesh_compression. The gallery has a matching local decoder.

For an optional reproducible compact export, run the normal repository exporter, preserve a copy of the raw GLB, install the exact versions listed in this local dev/package.json, then:

  node dev/pack.mjs /path/to/raw.glb model.glb /path/to/decoded-validation.glb

Run the gallery index tool afterward. Original texture PNG bytes are verified by the pack script. The optional third argument writes the actually decoded model for validation. No remote asset or Actions dependency.
