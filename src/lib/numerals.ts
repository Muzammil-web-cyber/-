const URDU_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** Convert Western (0-9) and Arabic-Indic (٠-٩) digits into standard Urdu digits (۰-۹). */
export function toUrduDigits(value: string | number): string {
  return String(value)
    .replace(/[0-9]/g, (d) => URDU_DIGITS[Number(d)])
    .replace(/[\u0660-\u0669]/g, (d) => URDU_DIGITS[d.charCodeAt(0) - 0x0660]);
}

/** Format a percentage consistently with Urdu digits (e.g. ۹۰%). */
export function formatUrduPercent(value: number): string {
  return `${toUrduDigits(Math.round(value))}%`;
}

/** Format a fraction string with Urdu digits (e.g. ۱/۳). Render inside dir="ltr". */
export function formatUrduFraction(num: number | string, den: number | string): string {
  return `${toUrduDigits(num)}/${toUrduDigits(den)}`;
}
