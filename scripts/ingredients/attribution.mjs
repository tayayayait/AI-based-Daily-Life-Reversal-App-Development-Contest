const NAMED_HTML_ENTITIES = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  quot: '"',
};

const HTTPS_LICENSE_HOSTS = new Set(["creativecommons.org", "www.kogl.or.kr"]);

export function decodeHtmlEntities(value) {
  if (typeof value !== "string") return value;

  return value.replace(
    /&(?:#(\d+)|#x([0-9a-f]+)|(amp|apos|gt|lt|quot));/gi,
    (match, decimal, hex, named) => {
      if (decimal) return String.fromCodePoint(Number.parseInt(decimal, 10));
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      return NAMED_HTML_ENTITIES[named.toLowerCase()] ?? match;
    },
  );
}

export function buildPublishedAttributionText(candidate) {
  const text = decodeHtmlEntities(candidate.attributionText ?? null);
  if (!text || candidate.attributionRequired === false) return text;
  return `${text} (크기 조정·WebP 변환)`;
}

export function normalizePublishedLicenseUrl(value) {
  if (typeof value !== "string") return value;

  try {
    const url = new URL(value);
    if (url.protocol === "http:" && HTTPS_LICENSE_HOSTS.has(url.hostname)) {
      url.protocol = "https:";
    }
    return url.toString();
  } catch {
    return value;
  }
}
