import type { AppLanguage } from '../i18n';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function padDatePart(value: number) {
  return value.toString().padStart(2, '0');
}

export function formatDisplayDate(timestamp: number, language: AppLanguage = 'en') {
  const date = new Date(timestamp);

  if (language === 'zh') {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  }

  return `${MONTH_LABELS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatMonthLabel(timestamp: number, language: AppLanguage = 'en') {
  const month = new Date(timestamp).getMonth();

  return language === 'zh' ? `${month + 1}月` : MONTH_LABELS[month];
}

export function formatMonth(timestamp: number, language: AppLanguage = 'en') {
  const year = new Date(timestamp).getFullYear();
  const month = formatMonthLabel(timestamp, language);

  return language === 'zh' ? `${year}年${month}` : `${month} ${year}`;
}

export function formatShortDateTime(timestamp: number, language: AppLanguage = 'en') {
  const date = new Date(timestamp);

  return `${formatShortDate(timestamp, language)} ${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}`;
}

export function formatShortDate(timestamp: number, language: AppLanguage = 'en') {
  const date = new Date(timestamp);

  if (language === 'zh') {
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }

  return `${MONTH_LABELS[date.getMonth()]} ${date.getDate()}`;
}

/** Noon keeps a calendar day on the same date when clocks change. */
export function toNoon(year: number, month: number, day: number) {
  return new Date(year, month, day, 12).getTime();
}

export function isSameDay(left: number, right: number) {
  return new Date(left).toDateString() === new Date(right).toDateString();
}

/** Weeks start on Sunday. */
export function weekdayLabels(language: AppLanguage) {
  return language === 'zh'
    ? ['日', '一', '二', '三', '四', '五', '六']
    : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
}

/** The days of a month, after as many nulls as it takes to put day 1 under its weekday. */
export function buildMonthGrid(year: number, month: number): (number | null)[] {
  const leadingBlanks = new Date(year, month, 1).getDay();
  const dayCount = new Date(year, month + 1, 0).getDate();

  return [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: dayCount }, (_, index) => index + 1),
  ];
}
