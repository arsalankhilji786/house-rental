/** Normalises Pakistani and international numbers to E.164. Returns null if invalid. */
export function normalizePhone(input: string): string | null {
  let value = input.replace(/[\s\-()]/g, "");
  if (value.startsWith("00")) value = `+${value.slice(2)}`;
  else if (/^03\d{9}$/.test(value)) value = `+92${value.slice(1)}`;
  else if (/^923\d{9}$/.test(value)) value = `+${value}`;
  return /^\+[1-9]\d{7,14}$/.test(value) ? value : null;
}
