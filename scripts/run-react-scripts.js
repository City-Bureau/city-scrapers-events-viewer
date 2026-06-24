#!/usr/bin/env node

const path = require("path")
const { spawnSync } = require("child_process")

const ROOT_DIR = path.resolve(__dirname, "..")
const nodeMajor = Number(process.versions.node.split(".")[0])
const legacyProviderFlag = "--openssl-legacy-provider"
const nodeOptions = process.env.NODE_OPTIONS || ""
const env = Object.assign({}, process.env)

if (nodeMajor >= 17 && !nodeOptions.includes(legacyProviderFlag)) {
  env.NODE_OPTIONS = [nodeOptions, legacyProviderFlag].filter(Boolean).join(" ")
}

const reactScriptsBin = path.join(
  ROOT_DIR,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "react-scripts.cmd" : "react-scripts"
)

const result = spawnSync(reactScriptsBin, process.argv.slice(2), {
  env,
  stdio: "inherit",
})

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}

process.exit(result.status === null ? 1 : result.status)
