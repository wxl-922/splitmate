import type { AppLanguage } from '../i18n';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function padDatePart(value: number) {
  return value.toString().padStart(2, '0');
}

export function formatDateParts(timestamp: number) {
  const date = new Date(timestamp);

  return {
    year: date.getFullYear().toString(),
    month: padDatePart(date.getMonth() + 1),
    day: padDatePart(date.getDate()),
  };
}

export function formatDisplayDate(timestamp: number, language: AppLanguage = 'en') {
  const date = new Date(timestamp);

  if (language === 'zh') {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  }

  return `${MONTH_LABELS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function parseDateParts(yearInput: string, monthInput: string, dayInput: string) {
  const year = Number(yearInput);
  const month = Number(monthInput);
  const day = Number(dayInput);

  if (
    !/^\d{4}$/.test(yearInput) ||
    !/^\d{1,2}$/.test(monthInput) ||
    !/^\d{1,2}$/.test(dayInput)
  ) {
    return null;
  }

  const date = new Date(year, month - 1, day, 12, 0, 0, 0);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date.getTime();
}
