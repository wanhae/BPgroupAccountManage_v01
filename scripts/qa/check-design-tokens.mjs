import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"

const root = process.cwd()
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const packageLock = existsSync(join(root, "package-lock.json"))
  ? JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"))
  : null

const chartPackages = [
  "@ant-design/charts",
  "@nivo/core",
  "@nivo/line",
  "@visx/visx",
  "apexcharts",
  "chart.js",
  "d3",
  "echarts",
  "highcharts",
  "plotly.js",
  "react-chartjs-2",
  "recharts",
  "victory"
]

const skippedDirectories = new Set([
  ".codegraph",
  ".data",
  ".git",
  ".next",
  ".omo",
  "coverage",
  "node_modules",
  "playwright-report",
  "src/generated",
  "test-results"
])

const scannedExtensions = new Set([".css", ".ts", ".tsx", ".mts", ".cts", ".js", ".mjs"])
const rawHexPattern = /#[0-9a-fA-F]{3,8}\b/g
const spacingDeclarationPattern = /\b(?:margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*([^;]*\d+(?:\.\d+)?px[^;]*)/g

const chartImports = sourceChartImports()
const chartPackageReport = inspectChartPackages(chartImports)

const failures = [
  ...chartPackageReport.failures,
  ...chartImportFailures(chartImports),
  ...sourceTokenFailures()
]

if (failures.length > 0) {
  console.error("Design token check failed:")
  for (const failure of failures) {
    console.error(`- ${failure}`)
  }
  process.exit(1)
}

console.log("Design token check passed:")
for (const message of chartPackageReport.messages) {
  console.log(`- ${message}`)
}
console.log("- no app source imports chart packages")
console.log("- raw hex colors stay inside DESIGN.md or CSS token definitions")
console.log("- layout spacing declarations use design tokens instead of raw px values")

function inspectChartPackages(chartImports) {
  const failures = []
  const directPackages = declaredChartPackages()
  for (const packageName of directPackages.runtime) {
    failures.push(`runtime chart package is declared in dependencies: ${packageName}`)
  }
  for (const packageName of directPackages.dev) {
    failures.push(`chart package is declared in devDependencies: ${packageName}`)
  }

  const installedPackages = installedChartPackages()
  for (const finding of installedPackages) {
    if (directPackages.all.has(finding.name)) {
      continue
    }
    if (isAllowedPrismaStudioChart(finding, chartImports)) {
      continue
    }
    if (isRuntimePackage(finding)) {
      failures.push(`runtime transitive chart package is installed: ${finding.name} at ${finding.path}`)
    } else {
      failures.push(`unapproved transitive chart package is installed: ${finding.name} at ${finding.path}`)
    }
  }

  return {
    failures,
    messages: chartPackageMessages(installedPackages)
  }
}

function declaredChartPackages() {
  const runtime = chartPackages.filter((packageName) => packageName in (packageJson.dependencies ?? {}))
  const dev = chartPackages.filter((packageName) => packageName in (packageJson.devDependencies ?? {}))
  return {
    runtime,
    dev,
    all: new Set([...runtime, ...dev])
  }
}

function installedChartPackages() {
  const packages = packageLock?.packages ?? {}
  return Object.entries(packages)
    .filter(([packagePath]) => packagePath.includes("node_modules/"))
    .map(([packagePath, metadata]) => ({
      name: packageNameFromPath(packagePath),
      path: packagePath,
      metadata,
      dependents: dependentsOf(packagePath)
    }))
    .filter((finding) => chartPackages.includes(finding.name))
}

function chartPackageMessages(installedPackages) {
  if (installedPackages.length === 0) {
    return ["no chart packages are installed in the npm tree"]
  }
  const allowedPackages = installedPackages
    .filter((finding) => isAllowedPrismaStudioChart(finding, []))
    .map((finding) => `${finding.name} via ${finding.dependents.join(", ")} (Prisma Studio dev tooling)`)
  return [
    "no top-level app chart dependencies are declared",
    `installed chart packages are limited to allowed transitive dev tooling: ${allowedPackages.join("; ")}`
  ]
}

function isAllowedPrismaStudioChart(finding, chartImports) {
  return finding.name === "chart.js"
    && finding.metadata.devOptional === true
    && finding.dependents.includes("@prisma/studio-core")
    && !chartImports.some((chartImport) => chartImport.packageName === "chart.js")
}

function isRuntimePackage(finding) {
  return finding.metadata.dev !== true && finding.metadata.devOptional !== true
}

function packageNameFromPath(packagePath) {
  const parts = packagePath.split("node_modules/").at(-1).split("/")
  return parts[0].startsWith("@") ? `${parts[0]}/${parts[1]}` : parts[0]
}

function dependentsOf(packagePath) {
  const packageName = packageNameFromPath(packagePath)
  const packages = packageLock?.packages ?? {}
  return Object.entries(packages)
    .filter(([, metadata]) => dependencyNames(metadata).includes(packageName))
    .map(([dependentPath]) => dependentPath === "" ? "root project" : packageNameFromPath(dependentPath))
}

function dependencyNames(metadata) {
  return [
    ...Object.keys(metadata.dependencies ?? {}),
    ...Object.keys(metadata.optionalDependencies ?? {}),
    ...Object.keys(metadata.peerDependencies ?? {})
  ]
}

function sourceChartImports() {
  const imports = []
  for (const filePath of sourceFiles(root)) {
    const relativePath = normalizePath(relative(root, filePath))
    const content = readFileSync(filePath, "utf8")
    const lines = content.split(/\r?\n/)
    for (const [lineIndex, line] of lines.entries()) {
      for (const specifier of moduleSpecifiers(line)) {
        const packageName = chartPackageForSpecifier(specifier)
        if (packageName) {
          imports.push({ packageName, relativePath, lineNumber: lineIndex + 1 })
        }
      }
    }
  }
  return imports
}

function moduleSpecifiers(line) {
  const specifiers = []
  const importPattern = /\bfrom\s+["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)|\brequire\s*\(\s*["']([^"']+)["']\s*\)|^\s*import\s+["']([^"']+)["']/g
  for (const match of line.matchAll(importPattern)) {
    specifiers.push(match[1] ?? match[2] ?? match[3] ?? match[4])
  }
  return specifiers
}

function chartPackageForSpecifier(specifier) {
  return chartPackages.find((packageName) => specifier === packageName || specifier.startsWith(`${packageName}/`))
}

function chartImportFailures(chartImports) {
  return chartImports.map((chartImport) =>
    `${chartImport.relativePath}:${chartImport.lineNumber} imports chart package ${chartImport.packageName}`
  )
}

function sourceTokenFailures() {
  const failures = []
  for (const filePath of sourceFiles(root)) {
    const relativePath = normalizePath(relative(root, filePath))
    const content = readFileSync(filePath, "utf8")
    failures.push(...rawHexFailures(relativePath, content))
    if (relativePath.endsWith(".css")) {
      failures.push(...spacingFailures(relativePath, content))
    }
  }
  return failures
}

function rawHexFailures(relativePath, content) {
  const failures = []
  const lines = content.split(/\r?\n/)
  for (const [lineIndex, line] of lines.entries()) {
    const matches = line.match(rawHexPattern) ?? []
    if (matches.length === 0) {
      continue
    }
    if (relativePath === "DESIGN.md") {
      continue
    }
    if (relativePath === "src/app/styles/tokens.css" && line.includes("--color-")) {
      continue
    }
    failures.push(`${relativePath}:${lineIndex + 1} raw color ${matches.join(", ")} must use DESIGN.md tokens`)
  }
  return failures
}

function spacingFailures(relativePath, content) {
  const failures = []
  const lines = content.split(/\r?\n/)
  for (const [lineIndex, line] of lines.entries()) {
    const matches = [...line.matchAll(spacingDeclarationPattern)]
    for (const match of matches) {
      failures.push(`${relativePath}:${lineIndex + 1} raw spacing "${match[0].trim()}" must use --space-* tokens`)
    }
  }
  return failures
}

function* sourceFiles(directory) {
  for (const entry of readdirSync(directory)) {
    const filePath = join(directory, entry)
    const relativePath = normalizePath(relative(root, filePath))
    if (isSkipped(relativePath)) {
      continue
    }
    const stats = statSync(filePath)
    if (stats.isDirectory()) {
      yield* sourceFiles(filePath)
    } else if (scannedExtensions.has(extensionOf(entry)) || entry === "DESIGN.md") {
      yield filePath
    }
  }
}

function isSkipped(relativePath) {
  for (const skippedDirectory of skippedDirectories) {
    if (relativePath === skippedDirectory || relativePath.startsWith(`${skippedDirectory}/`)) {
      return true
    }
  }
  return false
}

function extensionOf(fileName) {
  const extensionStart = fileName.lastIndexOf(".")
  return extensionStart === -1 ? "" : fileName.slice(extensionStart)
}

function normalizePath(path) {
  return path.replaceAll("\\", "/")
}
