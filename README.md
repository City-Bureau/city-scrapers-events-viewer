# City Scrapers Events Viewer

A generalized local preview app for [City Scrapers](https://github.com/City-Bureau/city-scrapers) event feed output.

This repository is a viewer and validator, not a scraper runtime. It runs a Create React App interface that reads City Scrapers JSONL event feeds, then renders them as a searchable list and calendar so scraper output can be checked before publishing.

## Setup

```bash
npm ci
npm start
```

`npm start` reads the default remote feeds configured in `src/config.js`.

## Test A Local Scraper Feed

The local development path uses `public/upcoming-local.json`. Create React App serves files from `public/` at the app root, so the viewer can fetch that file without a separate server.

From a City Scrapers checkout, generate JSON Lines output:

```bash
scrapy crawl <spider_name> -O upcoming-local.json -t jsonlines
```

Copy or write the feed into this repo:

```bash
cp /path/to/upcoming-local.json public/upcoming-local.json
```

Validate it:

```bash
npm run validate:feed
```

Start the viewer against the local feed:

```bash
npm run start:local
```

`npm run start:local` validates `public/upcoming-local.json`, then runs the app with:

```bash
REACT_APP_EVENT_SOURCES=./upcoming-local.json
```

That means you do not need to edit source code just to switch between the hosted feeds and your local scraper output.

## Validate Feed Files

The validator checks the feed shape the React app actually consumes:

```bash
npm run validate:feed
npm run validate:feed -- public/upcoming-local.json
npm run validate:feed -- path/to/feed-one.jl path/to/feed-two.jl
npm run validate:feed -- path/to/feed.jl --regions cle,akr --strict
```

By default, `npm run validate:feed` checks `public/upcoming-local.json`.

Errors are issues that can break parsing or rendering. Warnings are issues that usually render poorly or prevent filters/links from behaving as expected.

## Feed Contract

The app expects newline-delimited JSON, also called JSONL or jsonlines. It does not expect a JSON array.

Each non-empty line should be one event object with the City Scrapers/Open Civic Data fields below.

| Field                                                      | Why the viewer needs it                   | If missing or wrong                                             |
| ---------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------- |
| valid JSONL, one object per line                           | `src/App.js` parses the feed line by line | feed parsing fails                                              |
| `extras["cityscrapers.org/id"]` or legacy `extra[...]`     | event identity and region filtering       | event cannot be selected reliably; region filtering may miss it |
| id prefix before `_`                                       | region dropdown filtering                 | event does not appear under the expected region filter          |
| `extras["cityscrapers.org/agency"]` or legacy `extra[...]` | agency display and agency filter          | blank or incorrect agency filter values                         |
| `name`                                                     | event title                               | event title is blank                                            |
| `description`                                              | search text                               | search behavior is less predictable                             |
| `start_time`, `end_time`, `timezone`                       | list dates and calendar placement         | invalid dates or empty calendar placement                       |
| `location.name`                                            | event location display                    | location renders blank                                          |
| `sources` as an array                                      | agency-site link rendering                | missing or non-array values can crash the event card            |
| `sources[0].url`                                           | "View On Agency Site" link                | source link is blank or invalid                                 |

Use an empty array when there are no source links:

```json
{ "sources": [] }
```

## Runtime Configuration

Local and fork-specific changes should usually be made with environment variables before editing source.

### Event Sources

Use one or more comma-separated URLs or public-relative paths:

```bash
REACT_APP_EVENT_SOURCES=./upcoming-local.json npm start
REACT_APP_EVENT_SOURCES=./cle.json,./akr.json npm start
REACT_APP_EVENT_SOURCES=https://example.com/upcoming.json npm start
```

`%PUBLIC_URL%` is also supported inside configured source paths.

### Region Options

Region options use `value:Label` pairs. The value must match the scraper id prefix before the first underscore.

```bash
REACT_APP_REGION_OPTIONS=cle:Cleveland,akr:Akron npm start
```

For an event id like `cle_city_council_2026_06_24`, the region value is `cle`.

### App Title

```bash
REACT_APP_APP_TITLE="Local Scraper Preview" npm start
```

## Generalizing A Fork

This fork has been renamed from the Ohio-specific viewer to `city-scrapers-events-viewer`. The remaining default remote feeds and region options are still useful examples, but local scraper development should rely on `REACT_APP_EVENT_SOURCES` and `REACT_APP_REGION_OPTIONS`.

For a long-lived deployment, update:

- `src/config.js` default remote feed URLs
- `src/config.js` default region options
- `public/index.html` title
- `public/manifest.json` app name
- `package.json` `homepage`, if deploying to GitHub Pages

## Commands

```bash
npm ci
npm start
npm run start:local
npm run validate:feed
npm run build
npm test
```

## License

This application is open source code under the [MIT license](LICENSE).
