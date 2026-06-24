const currentYear = new Date().getFullYear()
const years = [currentYear, currentYear + 1]

const defaultEventSources = [
  "https://cityscrapers.blob.core.windows.net/meetings-feed-cle/upcoming.json",
  "https://cityscrapers.blob.core.windows.net/meetings-feed-akr/upcoming.json",
]

const defaultRegionOptions = [
  { label: "Cleveland", value: "cle" },
  { label: "Cuyahoga County", value: "cuya" },
  { label: "Akron", value: "akr" },
  { label: "Summit County", value: "summ" },
]

const splitList = (value = "") =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

const expandPublicUrl = (source) =>
  source.replace(/%PUBLIC_URL%/g, process.env.PUBLIC_URL || "")

const parseEventSources = (value) => splitList(value).map(expandPublicUrl)

const parseRegionOptions = (value) =>
  splitList(value)
    .map((option) => {
      const separator = option.includes("=") ? "=" : ":"
      const parts = option.split(separator)
      const optionValue = parts[0].trim()
      const label = (parts.slice(1).join(separator) || optionValue).trim()

      return { label, value: optionValue }
    })
    .filter(({ value }) => value)

const eventSources = parseEventSources(process.env.REACT_APP_EVENT_SOURCES)
const regionOptions = parseRegionOptions(process.env.REACT_APP_REGION_OPTIONS)

const config = {
  APP_TITLE: process.env.REACT_APP_APP_TITLE || "City Scrapers Events Viewer",
  EVENT_SOURCES: eventSources.length ? eventSources : defaultEventSources,
  EVENT_SOURCE: (eventSources.length ? eventSources : defaultEventSources)[0],
  REGION_OPTIONS: regionOptions.length ? regionOptions : defaultRegionOptions,
  MONTH_OPTIONS: [
    { label: "January", value: 0 },
    { label: "February", value: 1 },
    { label: "March", value: 2 },
    { label: "April", value: 3 },
    { label: "May", value: 4 },
    { label: "June", value: 5 },
    { label: "July", value: 6 },
    { label: "August", value: 7 },
    { label: "September", value: 8 },
    { label: "October", value: 9 },
    { label: "November", value: 10 },
    { label: "December", value: 11 },
  ],
  YEAR_OPTIONS: years.map((y) => {
    return { label: y, value: y }
  }),
}

export default config
