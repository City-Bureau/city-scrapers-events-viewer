# AGENTS.md

## Project Purpose

This repository is a generalized Create React App viewer for City Scrapers event feeds. It is meant to help scraper developers preview JSONL output locally before publishing feeds to hosted storage.

The app is not a scraper runtime. Scrapers are developed in a separate City Scrapers checkout, and this repo consumes the generated event feed files.

## Core Workflow

1. Generate scraper output as JSON Lines, not a JSON array.
2. Place the local feed at `public/upcoming-local.json`.
3. Run `npm run validate:feed`.
4. Run `npm run start:local` to serve the app against the local feed.

`npm start` still uses the default remote feeds configured in `src/config.js`.

## Feed Contract

The viewer expects one event object per line. Each object should follow the Open Civic Data shape produced by City Scrapers and include:

- `name`
- `description`
- `start_time`
- `end_time`
- `timezone`
- `location.name`
- `sources`, always as an array
- `extras["cityscrapers.org/id"]`, or legacy `extra["cityscrapers.org/id"]`
- `extras["cityscrapers.org/agency"]`, or legacy `extra["cityscrapers.org/agency"]`

Region filtering uses the prefix before the first underscore in `cityscrapers.org/id`.

## Configuration

Use environment variables instead of editing source for local feed testing:

- `REACT_APP_EVENT_SOURCES=./upcoming-local.json`
- `REACT_APP_EVENT_SOURCES=./cle.json,./akr.json`
- `REACT_APP_REGION_OPTIONS=cle:Cleveland,akr:Akron`
- `REACT_APP_APP_TITLE="City Scrapers Events Viewer"`

The local feeds are ignored by git when they match `public/upcoming-local*.json`, `public/upcoming-local*.jl`, or `public/upcoming-local*.jsonl`.

## Validation

Run:

```bash
npm run validate:feed
npm run validate:feed -- path/to/feed.jl
npm run validate:feed -- path/to/feed.jl --regions cle,akr --strict
```

Errors indicate feed issues that break parsing or rendering. Warnings indicate fields that render poorly or will not work with current filters.

## React Scripts Wrapper

Package scripts call `scripts/run-react-scripts.js` instead of `react-scripts` directly. The wrapper adds `--openssl-legacy-provider` only on Node 17+, which keeps this older CRA/Webpack stack working on current Node without breaking older Node installs.

## Editing Notes

- Keep the app dependency-light; this is a preview harness, not a production scraper platform.
- Keep feed parsing compatible with both `extras` and legacy `extra`.
- Do not commit generated local feeds.
- Prefer small documentation updates whenever the local scraper-testing workflow changes.
