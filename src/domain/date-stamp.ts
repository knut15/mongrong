// 날짜 각인(REQ-006). 촬영일(EXIF DateTimeOriginal)을 쓰고 없으면 오늘 날짜를 쓴다.

export type CalendarDate = { readonly year: number; readonly month: number; readonly day: number };

const two = (n: number) => String(n).padStart(2, '0');

/** `'YY MM DD` (예: '26 11 18) */
export function formatDateStamp(date: CalendarDate): string {
  return `'${two(date.year % 100)} ${two(date.month)} ${two(date.day)}`;
}

/** EXIF 날짜 `YYYY:MM:DD HH:MM:SS`를 읽는다. 형식이 다르거나 없는 날짜면 null */
export function parseExifDate(value: string | undefined | null): CalendarDate | null {
  const m = value ? /^(\d{4}):(\d{2}):(\d{2})/.exec(value.trim()) : null;
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function stampDate(exifDateTimeOriginal: string | undefined | null, today: CalendarDate): CalendarDate {
  return parseExifDate(exifDateTimeOriginal) ?? today;
}
