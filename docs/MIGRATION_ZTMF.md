# ZTMF 1.0 site migration

The home page and nine archived ZTMF pages compile through `ztmf-site/1.0`.
Timeline, Timeline Editor Pro and Kaleidoskopus 2 are built as separate static ZTMF page projects from a pinned Lumo Framework commit.
Electric Trains remains a separate static app with its own repository lifecycle.

The original `.ztmf` sources are preserved below `_legacy_ztmf/templates/`, which Jekyll does not publish.

Checker no longer uses the public `cors-anywhere` proxy. CORS/network failures are indeterminate rather than confirmed broken URLs.
Countries loads same-origin XML with size and record limits, then renders cells through DOM APIs.
Favicon Generator accepts PNG/JPEG/WebP, caps files at 10 MiB and images at 16 megapixels.

Aura and its bundles, old Timeline bundles and the old PixiJS Kaleidoskopus page are removed during site cleanup. Backgrounds are provided by the Lumo ESM runtime.
