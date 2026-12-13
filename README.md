# smdiff-cli

Compare two `sitemap.xml` files and print the URLs that were added, removed, or
given a new `lastmod` value. The XML reader is a small tag scanner built on
`node:fs`, so the project installs no dependencies.

```sh
git clone https://github.com/omas-droeshaut/smdiff-cli
cd smdiff-cli
node --experimental-strip-types src/cli.ts old.xml new.xml
```

Flags: `--json` prints the diff as JSON, `--quiet` prints only the summary,
`--fail-on-change` returns exit code 1 when anything moved.

Exit codes: `0` for no change, `1` for a change under `--fail-on-change`, `2`
for bad arguments or an unreadable file.

Tests run with `npm test`, which wraps `node --test`.
