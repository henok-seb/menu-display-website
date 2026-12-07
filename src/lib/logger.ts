type LogLevel = "info" | "warn" | "error";

export function logEvent(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): string {
  const entry = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...meta,
  });

  if (level === "error") {
    console.error(entry);
  } else if (level === "warn") {
    console.warn(entry);
  } else {
    console.info(entry);
  }

  return entry;
}
