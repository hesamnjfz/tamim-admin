import { toJalaali } from "jalaali-js";

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

/** هم‌تراز با خروجی `Date#getDay()` (۰ یکشنبه تا ۶ شنبه) */
const WEEKDAYS_FA = [
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنج‌شنبه",
  "جمعه",
  "شنبه",
] as const;

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

export function formatJalaliToday(date: Date): string {
  const { jy, jm, jd } = toJalaali(date);
  const weekday = WEEKDAYS_FA[date.getDay()];
  const month = JALALI_MONTHS[jm - 1];
  return `${weekday}، ${toPersianDigits(jd)} ${month} ${toPersianDigits(jy)}`;
}

/** برای محور افقی نمودار؛ کوتاه و بدون خط خوردگی در موبایل */
export function formatJalaliCompact(date: Date): string {
  const { jm, jd } = toJalaali(date);
  return `${toPersianDigits(jd)}/${toPersianDigits(jm)}`;
}
