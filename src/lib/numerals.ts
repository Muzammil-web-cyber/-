/** Convert any Urdu (U+06F0..U+06F9) or Arabic-Indic (U+0660..U+0669) digits into Western digits (0-9). */
export function toWesternDigits(value: string | number): string {
  return String(value)
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** Format numbers consistently using Western digits (0-9). */
export function toUrduDigits(value: string | number): string {
  return toWesternDigits(value);
}

/** Format a percentage consistently with Western digits (e.g. 90%). */
export function formatUrduPercent(value: number): string {
  return `${Math.round(value)}%`;
}

/** Format a fraction string with Western digits (e.g. 1/3). Render inside dir="ltr". */
export function formatUrduFraction(num: number | string, den: number | string): string {
  return `${toWesternDigits(num)}/${toWesternDigits(den)}`;
}
