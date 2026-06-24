# CLAUDE.md

This repository is a generalized viewer and validator for City Scrapers event feed output.

## What To Know First

- The app is a Create React App front end.
- It consumes newline-delimited JSON event feeds from `src/config.js`.
- Local scraper previews should use `public/upcoming-local.json`.
- Generated local feeds are ignored by git.
- The validator lives at `scripts/validate-feed.js`.

## Common Commands

```bash
npm ci
npm run validate:feed
npm run validate:feed -- public/upcoming-local.json --strict
npm run start:local
npm start
npm run build
```

These package scripts call `scripts/run-react-scripts.js`, which adds the OpenSSL legacy provider flag on Node 17+ for compatibility with the older CRA/Webpack dependency stack.

## Local Feed Testing

Generate JSONL from a City Scrapers checkout:

```bash
scrapy crawl <spider_name> -O /tmp/upcoming-local.json -t jsonlines
```

Then copy the file into this repo's `public/` directory:

```bash
cp /tmp/upcoming-local.json public/upcoming-local.json
```

Validate before starting the app:

```bash
npm run validate:feed
```

Then run:

```bash
npm run start:local
```

`npm run start:local` sets `REACT_APP_EVENT_SOURCES=./upcoming-local.json`, so source code edits are not needed for routine local testing.

## Environment Overrides

```bash
REACT_APP_EVENT_SOURCES=./one.json,./two.json npm start
REACT_APP_REGION_OPTIONS=cle:Cleveland,akr:Akron npm start
REACT_APP_APP_TITLE="Local Scraper Preview" npm start
```

Region option values must match the prefix before the first underscore in `extras["cityscrapers.org/id"]`.

## Feed Requirements

The viewer expects JSONL. Each non-empty line must be one event object. Required fields:

- `name`
- `description`
- `start_time`
- `end_time`
- `timezone`
- `location`
- `sources`
- `extras` or `extra`

The app specifically reads:

- `extras["cityscrapers.org/id"]`
- `extras["cityscrapers.org/agency"]`
- `location.name`
- `sources[0].url`

Keep `sources` as an array, even when empty.
