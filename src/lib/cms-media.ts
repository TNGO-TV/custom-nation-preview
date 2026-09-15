/** Public assets only: no protocol-relative URLs, credentials or private API paths. */
export function safeMedia(value: string): boolean {
  if (!value) return true;
  if (/[\\\s]/.test(value) || [...value].some((c) => c.charCodeAt(0) < 32))
    return false;
  if (/^\/(?:images|videos)\//.test(value)) {
    try {
      const decoded = decodeURIComponent(value);
      return (
        !decoded.includes("..") &&
        !decoded.includes("\\") &&
        !decoded.includes("?") &&
        !decoded.includes("#")
      );
    } catch {
      return false;
    }
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
