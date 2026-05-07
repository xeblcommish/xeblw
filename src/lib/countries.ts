// Maps team city to ISO 3166-1 alpha-2 code for flag rendering.
// Flags via https://flagcdn.com (e.g. https://flagcdn.com/w80/us.png)
export const CITY_TO_ISO: Record<string, string> = {
  America: "us",
  Argentina: "ar",
  Australia: "au",
  Brazil: "br",
  Canada: "ca",
  Chad: "td",
  Chile: "cl",
  China: "cn",
  Colombia: "co",
  Cuba: "cu",
  Egypt: "eg",
  England: "gb-eng",
  Greenland: "gl",
  Haiti: "ht",
  Italy: "it",
  Japan: "jp",
  Kenya: "ke",
  Madagascar: "mg",
  Mexico: "mx",
  "New Zealand": "nz",
  Nigeria: "ng",
  Peru: "pe",
  "Puerto Rico": "pr",
  Russia: "ru",
  Samoa: "ws",
  "South Africa": "za",
  Venezuela: "ve",
  Zimbabwe: "zw",
};

export function flagUrl(city: string, size: 40 | 80 | 160 = 80): string {
  const iso = CITY_TO_ISO[city] ?? "un";
  // gb-eng requires the special path
  if (iso.includes("-")) return `https://flagcdn.com/${iso}.svg`;
  return `https://flagcdn.com/w${size}/${iso}.png`;
}

// Resolve a country (city) from a partial name like "Italy", "TBD", etc.
export function resolveCity(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (CITY_TO_ISO[trimmed]) return trimmed;
  const lower = trimmed.toLowerCase();
  for (const c of Object.keys(CITY_TO_ISO)) {
    if (c.toLowerCase() === lower) return c;
  }
  return null;
}
