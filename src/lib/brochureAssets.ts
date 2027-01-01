export function resolveTeamImage(rawPath: string): string {
  if (rawPath.startsWith("/departments/")) return rawPath;
  const filename = rawPath.replace(/^\/+/, "");
  return `/team/${encodeURIComponent(filename)}`;
}

export function resolveMediaImage(rawPath: string): string {
  const filename = rawPath.replace(/^\/?Media\//i, "").replace(/^\/+/, "");
  return `/media/${encodeURIComponent(filename)}`;
}
