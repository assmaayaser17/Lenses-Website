/** Egyptian mobile number: accepts Arabic digits, spaces and +20 / 0020 prefixes; returns 01XXXXXXXXX. */
export function normalizePhone(raw: string) {
  let d = raw.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0)).replace(/\D/g, '');
  if (d.startsWith('0020')) d = d.slice(4);
  else if (d.startsWith('20') && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = `0${d}`;
  return d;
}
export const isEgyptianMobile = (raw: string) => /^01[0125]\d{8}$/.test(normalizePhone(raw));
