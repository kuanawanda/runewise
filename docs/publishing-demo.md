# Publishing the static demo

The game runs entirely in the browser. nginx can serve it from a subfolder without Node, a backend database, a service worker, or route rewrites. New games save in the player's browser. Browser data is not synchronized between devices. The `#forest`, `#cave`, and `#report` shortcuts are disposable previews and do not write progress to real save slots.

## Build a traceable release

Use a clean checkout of the desired revision, then:

```sh
npm ci
npm test
npm run package:demo
```

To publish only reviewed chapters, name them: `VITE_CHAPTERS=ch1,ch2 npm run package:demo`. Chapters left out show as planned on the realm map and can't be reached. Without the variable, every merged chapter is included.

For playtest builds, add `VITE_SYNC_URL=<inbox web app URL>` so set-up players' saves back themselves up to Drive (docs/cloud-backup.md). Without it the build has no cloud backup.

`dist/publish/` contains a versioned `runewise-<commit>-<content-hash>.html`, `index.html`, and `release.json` with the source commit, byte sizes and SHA-256 checksums. The versioned file inlines the application and styles; packaging rejects leftover script/stylesheet references. Google Fonts links are removed, using the existing system-font fallbacks. Keep the manifest with release records; only the two HTML files need to be public.

The entry point redirects to the immutable game filename and preserves query strings and demo hashes. Saves are keyed by origin rather than release filename, so updating the release on the same HTTPS origin preserves browser saves. Other applications on that origin share the browser security boundary; do not put secret data in the public folder.

## KuanLab destination

- Globus collection: **KuanLab-CC0928-MEDNCD-W**
- Collection ID: `036f47b0-a5d9-4e7c-82e7-6e0c0a3a6f20`
- Collection-relative folder: `/nginx_share/Aaron/runewise/`
- Stable play URL: <https://images.kuanlab.yale.edu/nginx_share/Aaron/runewise/>

For the first deployment, Aaron’s Laptop (`1950b68a-2308-11f0-a6ec-02e4c6a0d417`) transferred from `/Users/atk42/globus_staging/runewise-preview/`. Its collection could not read the OneDrive workspace directly, so only the two public HTML files were copied to staging. Collection-to-collection transfer used existing access; browser Upload requested an additional HTTPS consent.

In the Globus File Manager, upload the versioned game HTML first. For a two-file release the browser Upload control is sufficient; a collection-to-collection transfer is useful for larger future asset packs. Confirm the file is present, fetch it by HTTPS, and compare its SHA-256 against `release.json`. Open it in a browser and check the title screen, a demo lesson, and the console before publishing `index.html` last.

For updates, never overwrite a versioned game file. Replace only the small `index.html` after validating the new release. Keep the previous game file and its old index for rollback; uploading that old index restores the previous entry point. Configure nginx to revalidate `index.html` (`Cache-Control: no-cache`) if server configuration is available. Without that setting clients may need a refresh to pick up a changed index. Avoid deleting old versions while players may still be using them.

Share the stable directory URL, or create a short link targeting it. A short link should not target an individual versioned HTML file. (The first short link did, and stayed on the Nov 29 release. Those two Nov 29 files, `runewise-0c42e15d893d-…` and `runewise-ffa16a7155ff-…`, were replaced on the server with small forwarders to `./`, keeping the hash. The originals are in `~/globus_staging/retired/`. Re-upload one from there only if a rollback ever needs it.) From release 97b3755 on, a game opened from an old file offers the current release on its title screen. Publishing does not imply merging the source PRs; record the deployed branch and exact commit separately.

## Release check

1. Unit tests and TypeScript checks pass.
2. HTTPS returns 200 and `text/html`; downloaded bytes match the manifest.
3. Both the stable URL and `#cave` redirect work under the nested path.
4. Title screen renders, keyboard/touch controls respond, and a question can be answered with free hints.
5. Verify normal save/load across a refresh before broader playtesting; previews deliberately do not save.
6. Check narrow screens and one representative lower-end device before advertising full mobile support.

The current visual concepts are a separate proposal and are not runtime assets in this demo. Chapters 2–4 are merged; choose which ones a public release includes with `VITE_CHAPTERS` (above).
