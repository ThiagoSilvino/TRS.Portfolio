# Public Taste Index

The standalone public collection is served at `/tasteindex` through a scoped rewrite to `public/tasteindex/index.html`. The existing portfolio homepage and project content are retained.

The published snapshot contains reference thumbnails, display titles, suggested themes, source credits/links, material suggestions, semantic image signatures and precomputed color/light/composition/texture descriptors. It does not require the private Mac server or model weights to be online. AI suggestions remain unreviewed.

The exporter deliberately excludes journal notes, project assignments, related private pages, original file names, local paths, captured/added timestamps, raw OCR and access credentials. Finder and private editing controls are absent. The private collection is not modified by publication. Public images and metadata are accessible to anyone visiting the deployment.

## Refreshing the snapshot

Run `scripts/export-tasteindex.py` with explicit private inputs outside this repository:

```sh
python3 scripts/export-tasteindex.py \
  --index /path/to/private-index.json \
  --look /path/to/private-look.json \
  --vault /path/to/private-vault \
  --exports /path/to/approved-collector-export.json \
  --out public/tasteindex
```

The private index can be obtained from the local application's `/api/index` endpoint. Do not commit that private response, the source vault, original collector exports, authentication keys or model caches. Only the allowlisted generated output belongs in this repository. Every exported image is checked against its content digest, and private-field checks run before the public JSON is written.

The website's Refresh collection button reloads the deployed snapshot. It does not synchronize a visitor's browser with the private vault.

## Validation

```sh
npm ci
npm run build
npm run start -- --port 3007
npm run check:tasteindex
```

The check verifies every image digest, matching feature versions, excluded private fields, the preserved homepage, the route and trailing-slash behavior. An isolated Chrome session checks desktop and phone-sized layouts, image loading, paging, search/theme filters, details, all graph modes, full-collection semantic neighbors, zoom, absence of private-server requests, and JavaScript errors. Set `CHROME_PATH` if Chrome is not installed in the standard macOS location. Browser emulation is not a physical Safari/iPhone test.

The dependency lockfile and Node 22 engine make deployments reproducible. Next.js was updated to a maintained version compatible with the existing Pages Router and React 18 after auditing the older dependency.
