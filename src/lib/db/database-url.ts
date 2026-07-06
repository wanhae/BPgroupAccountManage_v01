import { dirname, isAbsolute, resolve } from "node:path"

const FILE_URL_PREFIX = "file:"
const WINDOWS_ABSOLUTE_PATH = /^[A-Za-z]:[\\/]/

export function resolveSqliteDatabaseUrl(databaseUrl: string, projectRoot = resolveProjectRoot()): string {
  if (databaseUrl === ":memory:" || !databaseUrl.startsWith(FILE_URL_PREFIX)) {
    return databaseUrl
  }

  const sqlitePath = databaseUrl.slice(FILE_URL_PREFIX.length)
  if (sqlitePath.length === 0 || isAbsoluteSqlitePath(sqlitePath)) {
    return databaseUrl
  }

  return `${FILE_URL_PREFIX}${resolve(projectRoot, sqlitePath)}`
}

function resolveProjectRoot(): string {
  const packageJsonPath = process.env["npm_package_json"]
  if (packageJsonPath !== undefined && packageJsonPath.length > 0) {
    return dirname(packageJsonPath)
  }
  return process.cwd()
}

function isAbsoluteSqlitePath(sqlitePath: string): boolean {
  return isAbsolute(sqlitePath) || WINDOWS_ABSOLUTE_PATH.test(sqlitePath) || sqlitePath.startsWith("\\\\")
}
