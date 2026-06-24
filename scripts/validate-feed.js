#!/usr/bin/env node

const fs = require("fs")
const path = require("path")

const ROOT_DIR = path.resolve(__dirname, "..")
const DEFAULT_FEED = "public/upcoming-local.json"
const MAX_ISSUES_TO_PRINT = 80

const USAGE = `
Usage:
  npm run validate:feed
  npm run validate:feed -- public/upcoming-local.json
  npm run validate:feed -- feed-one.jl feed-two.jl --regions cle,akr

Options:
  --regions <ids>   Comma-separated region prefixes to check against.
                    Defaults to REACT_APP_REGION_OPTIONS, then src/config.js.
  --allow-empty     Permit an empty feed file.
  --strict          Exit non-zero on warnings as well as errors.
  -h, --help        Show this help text.
`

const splitCsv = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

const parseRegionOptionValue = (option) =>
  String(option || "")
    .split(/[=:]/)[0]
    .trim()

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value)

const hasText = (value) => typeof value === "string" && value.trim().length > 0

const pluralize = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`

const resolveFilePath = (filePath) =>
  path.isAbsolute(filePath) ? filePath : path.join(ROOT_DIR, filePath)

const parseArgs = (argv) => {
  const options = {
    allowEmpty: false,
    files: [],
    help: false,
    regions: null,
    strict: false,
  }

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]

    if (arg === "-h" || arg === "--help") {
      options.help = true
    } else if (arg === "--allow-empty") {
      options.allowEmpty = true
    } else if (arg === "--strict") {
      options.strict = true
    } else if (arg === "--regions") {
      index += 1
      options.regions = splitCsv(argv[index])
    } else if (arg.startsWith("--regions=")) {
      options.regions = splitCsv(arg.slice("--regions=".length))
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`)
    } else {
      options.files.push(arg)
    }
  }

  if (!options.files.length) {
    options.files.push(DEFAULT_FEED)
  }

  return options
}

const readRegionIds = (explicitRegions) => {
  if (explicitRegions) {
    return explicitRegions
  }

  const envRegions = splitCsv(process.env.REACT_APP_REGION_OPTIONS).map(
    parseRegionOptionValue
  )
  if (envRegions.length) {
    return envRegions
  }

  const configPath = path.join(ROOT_DIR, "src", "config.js")
  const configText = fs.readFileSync(configPath, "utf8")
  const defaultRegionBlock = configText.match(
    /const defaultRegionOptions = \[([\s\S]*?)\]\s*\n/
  )

  if (!defaultRegionBlock) {
    return []
  }

  const regionIds = []
  const valuePattern = /value:\s*["']([^"']+)["']/g
  let match = valuePattern.exec(defaultRegionBlock[1])

  while (match !== null) {
    regionIds.push(match[1])
    match = valuePattern.exec(defaultRegionBlock[1])
  }

  return regionIds.filter(Boolean)
}

const isValidTimeZone = (timezone) => {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: timezone })
    return true
  } catch (error) {
    return false
  }
}

const addIssue = (result, type, line, message) => {
  result[type].push({ line, message })
}

const validateTimestamp = (result, line, event, fieldName) => {
  if (!hasText(event[fieldName])) {
    addIssue(result, "errors", line, `Missing required "${fieldName}" string.`)
    return
  }

  if (Number.isNaN(Date.parse(event[fieldName]))) {
    addIssue(
      result,
      "errors",
      line,
      `"${fieldName}" is not parseable as a date/time: ${event[fieldName]}`
    )
  }
}

const validateEvent = (result, line, event, regions) => {
  if (!isObject(event)) {
    addIssue(
      result,
      "errors",
      line,
      "Each JSONL line must be one event object."
    )
    return
  }

  const extras = event.extras || event.extra

  if (!hasText(event.name)) {
    addIssue(result, "errors", line, 'Missing required "name" string.')
  }

  if (typeof event.description !== "string") {
    addIssue(
      result,
      "warnings",
      line,
      '"description" should be a string so search text stays predictable.'
    )
  }

  if (!isObject(extras)) {
    addIssue(
      result,
      "errors",
      line,
      'Missing required "extras" object. Older "extra" objects are also accepted.'
    )
  } else {
    const scraperId = extras["cityscrapers.org/id"]
    const agency = extras["cityscrapers.org/agency"]

    if (!hasText(scraperId)) {
      addIssue(
        result,
        "errors",
        line,
        'Missing required extras["cityscrapers.org/id"] string.'
      )
    } else {
      const prefix = scraperId.split("_")[0]

      if (prefix === scraperId) {
        addIssue(
          result,
          "warnings",
          line,
          `Scraper id "${scraperId}" has no underscore prefix for region filters.`
        )
      } else if (regions.length && !regions.includes(prefix)) {
        addIssue(
          result,
          "warnings",
          line,
          `Region prefix "${prefix}" is not configured. Known prefixes: ${regions.join(
            ", "
          )}.`
        )
      }
    }

    if (!hasText(agency)) {
      addIssue(
        result,
        "errors",
        line,
        'Missing required extras["cityscrapers.org/agency"] string.'
      )
    }
  }

  validateTimestamp(result, line, event, "start_time")
  validateTimestamp(result, line, event, "end_time")

  if (!hasText(event.timezone)) {
    addIssue(result, "errors", line, 'Missing required "timezone" string.')
  } else if (!isValidTimeZone(event.timezone)) {
    addIssue(result, "errors", line, `Invalid timezone: ${event.timezone}`)
  }

  if (!isObject(event.location)) {
    addIssue(result, "errors", line, 'Missing required "location" object.')
  } else if (!hasText(event.location.name)) {
    addIssue(
      result,
      "warnings",
      line,
      'Missing "location.name"; the viewer will render a blank location.'
    )
  }

  if (!Array.isArray(event.sources)) {
    addIssue(
      result,
      "errors",
      line,
      'Missing required "sources" array. Use [] when there are no source links.'
    )
  } else {
    event.sources.forEach((source, index) => {
      if (!isObject(source)) {
        addIssue(
          result,
          "warnings",
          line,
          `sources[${index}] should be an object with a URL.`
        )
      } else if (!hasText(source.url)) {
        addIssue(
          result,
          "warnings",
          line,
          `sources[${index}].url is missing; the agency-site link will be blank.`
        )
      } else if (!/^https?:\/\//.test(source.url)) {
        addIssue(
          result,
          "warnings",
          line,
          `sources[${index}].url is not an http(s) URL: ${source.url}`
        )
      }
    })
  }
}

const validateFile = (filePath, regions, options) => {
  const absolutePath = resolveFilePath(filePath)
  const displayPath = path.relative(ROOT_DIR, absolutePath) || filePath
  const result = {
    displayPath,
    errors: [],
    eventCount: 0,
    warnings: [],
  }

  if (!fs.existsSync(absolutePath)) {
    addIssue(result, "errors", null, `File does not exist: ${displayPath}`)
    return result
  }

  const contents = fs.readFileSync(absolutePath, "utf8").replace(/^\uFEFF/, "")
  const trimmedContents = contents.trim()

  if (!trimmedContents) {
    const type = options.allowEmpty ? "warnings" : "errors"
    addIssue(result, type, null, `Feed is empty: ${displayPath}`)
    return result
  }

  if (trimmedContents.startsWith("[")) {
    addIssue(
      result,
      "errors",
      1,
      "Feed looks like a JSON array. Export JSONL/jsonlines instead: one event object per line."
    )
    return result
  }

  contents.split(/\r?\n/).forEach((lineText, index) => {
    const line = index + 1
    const trimmedLine = lineText.trim()

    if (!trimmedLine) {
      return
    }

    let event

    try {
      event = JSON.parse(trimmedLine)
    } catch (error) {
      addIssue(result, "errors", line, `Invalid JSON: ${error.message}`)
      return
    }

    result.eventCount += 1
    validateEvent(result, line, event, regions)
  })

  if (!result.eventCount) {
    const type = options.allowEmpty ? "warnings" : "errors"
    addIssue(result, type, null, "Feed has no event objects.")
  }

  return result
}

const printIssues = (label, issues, displayPath) => {
  if (!issues.length) {
    return
  }

  console.log(`\n${label}:`)
  issues.slice(0, MAX_ISSUES_TO_PRINT).forEach(({ line, message }) => {
    const location = line ? `${displayPath}:${line}` : displayPath
    console.log(`  ${location}: ${message}`)
  })

  if (issues.length > MAX_ISSUES_TO_PRINT) {
    console.log(
      `  ... ${pluralize(
        issues.length - MAX_ISSUES_TO_PRINT,
        "more issue"
      )} omitted.`
    )
  }
}

const main = () => {
  const options = parseArgs(process.argv.slice(2))

  if (options.help) {
    console.log(USAGE.trim())
    return
  }

  const regions = readRegionIds(options.regions)
  const results = options.files.map((filePath) =>
    validateFile(filePath, regions, options)
  )

  let totalErrors = 0
  let totalWarnings = 0
  let totalEvents = 0

  results.forEach((result) => {
    totalErrors += result.errors.length
    totalWarnings += result.warnings.length
    totalEvents += result.eventCount

    console.log(
      `${result.displayPath}: ${pluralize(
        result.eventCount,
        "event"
      )}, ${pluralize(result.errors.length, "error")}, ${pluralize(
        result.warnings.length,
        "warning"
      )}`
    )
    printIssues("Errors", result.errors, result.displayPath)
    printIssues("Warnings", result.warnings, result.displayPath)
  })

  console.log(
    `\nChecked ${pluralize(totalEvents, "event")} across ${pluralize(
      results.length,
      "file"
    )}.`
  )

  if (totalErrors || (options.strict && totalWarnings)) {
    process.exitCode = 1
  }
}

try {
  main()
} catch (error) {
  console.error(error.message)
  console.error("\n" + USAGE.trim())
  process.exitCode = 1
}
