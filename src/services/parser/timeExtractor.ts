import { addDays, startOfDay } from '../../utils/date';
import { chineseNumberMap, timePeriodDefaults, weekdayMap } from './rules/timePatterns';

export interface ExtractedDateTime {
  startDate?: Date;
  startTime?: string;
  endTime?: string;
  duration?: number;
  matchedText: string[];
}

export function extractDateTime(text: string, now = new Date()): ExtractedDateTime {
  const matchedText: string[] = [];
  const offset = extractOffset(text, now);
  if (offset) return offset;

  const startDate = extractDate(text, now, matchedText) ?? startOfDay(now);
  const time = extractTime(text, matchedText);
  const period = Object.keys(timePeriodDefaults).find((keyword) => text.includes(keyword));

  if (period) {
    matchedText.push(period);
  }

  return {
    startDate,
    startTime: time ?? (period ? `${timePeriodDefaults[period].toString().padStart(2, '0')}:00` : undefined),
    duration: 60,
    matchedText
  };
}

export function hasTimeExpression(text: string): boolean {
  return /(今天|明天|后天|大后天|下周|这周|这个周|周[一二两三四五六日天]|星期[一二两三四五六日天]|\d{1,2}月\d{1,2}|[早上上午中午下午晚上今晚]|点|半小时后|小时后|分钟后|:\d{2}|：\d{2})/.test(
    text
  );
}

function extractOffset(text: string, now: Date): ExtractedDateTime | undefined {
  const halfHour = text.match(/半小时后/);
  if (halfHour) {
    const target = new Date(now.getTime() + 30 * 60_000);
    return {
      startDate: startOfDay(target),
      startTime: toClock(target),
      duration: 60,
      matchedText: [halfHour[0]]
    };
  }

  const minutes = text.match(/([一二两三四五六七八九十\d]+)分钟后/);
  if (minutes) {
    const target = new Date(now.getTime() + parseChineseNumber(minutes[1]) * 60_000);
    return {
      startDate: startOfDay(target),
      startTime: toClock(target),
      duration: 60,
      matchedText: [minutes[0]]
    };
  }

  const hours = text.match(/([一二两三四五六七八九十\d]+)小时后/);
  if (hours) {
    const target = new Date(now.getTime() + parseChineseNumber(hours[1]) * 60 * 60_000);
    return {
      startDate: startOfDay(target),
      startTime: toClock(target),
      duration: 60,
      matchedText: [hours[0]]
    };
  }

  return undefined;
}

function extractDate(text: string, now: Date, matchedText: string[]): Date | undefined {
  if (text.includes('大后天')) {
    matchedText.push('大后天');
    return startOfDay(addDays(now, 3));
  }

  if (text.includes('后天')) {
    matchedText.push('后天');
    return startOfDay(addDays(now, 2));
  }

  if (text.includes('明天')) {
    matchedText.push('明天');
    return startOfDay(addDays(now, 1));
  }

  if (text.includes('今天') || text.includes('今日') || text.includes('今晚')) {
    matchedText.push(text.includes('今晚') ? '今晚' : '今天');
    return startOfDay(now);
  }

  const monthDay = text.match(/(\d{1,2}|[一二两三四五六七八九十]+)月(\d{1,2}|[一二两三四五六七八九十]+)(?:日|号)?/);
  if (monthDay) {
    const month = parseChineseNumber(monthDay[1]) - 1;
    const day = parseChineseNumber(monthDay[2]);
    const candidate = startOfDay(new Date(now.getFullYear(), month, day));
    if (candidate.getTime() < startOfDay(now).getTime()) {
      candidate.setFullYear(candidate.getFullYear() + 1);
    }
    matchedText.push(monthDay[0]);
    return candidate;
  }

  const week = text.match(/(下周|下星期|这周|这个周|周|星期)([一二两三四五六日天])/);
  if (week) {
    const targetDay = weekdayMap[week[2]];
    const currentDay = now.getDay();
    let diff = targetDay - currentDay;
    if (week[1].startsWith('下')) {
      diff += diff <= 0 ? 7 : 0;
      diff += 7;
    } else if (week[1] === '周' || week[1] === '星期') {
      diff += diff <= 0 ? 7 : 0;
    }

    matchedText.push(week[0]);
    return startOfDay(addDays(now, diff));
  }

  return undefined;
}

function extractTime(text: string, matchedText: string[]): string | undefined {
  const colonTime = text.match(/([01]?\d|2[0-3])[:：]([0-5]\d)/);
  if (colonTime) {
    matchedText.push(colonTime[0]);
    return `${colonTime[1].padStart(2, '0')}:${colonTime[2]}`;
  }

  const pointTime = text.match(/([零一二两三四五六七八九十\d]{1,3})(?:点|时)(半|[零一二两三四五六七八九十\d]{1,2}分?)?/);
  if (!pointTime) return undefined;

  const period = Object.keys(timePeriodDefaults).find((keyword) => text.includes(keyword));
  let hour = parseChineseNumber(pointTime[1]);
  let minute = 0;

  if (pointTime[2]) {
    minute = pointTime[2] === '半' ? 30 : parseChineseNumber(pointTime[2].replace('分', ''));
  }

  if ((period === '下午' || period === '晚上' || period === '今晚') && hour < 12) {
    hour += 12;
  }

  if ((period === '早上' || period === '上午') && hour === 12) {
    hour = 0;
  }

  matchedText.push(pointTime[0]);
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

function parseChineseNumber(value: string): number {
  if (/^\d+$/.test(value)) return Number(value);
  const chars = Array.from(value);

  if (value === '十') return 10;
  if (value.startsWith('十')) return 10 + (chineseNumberMap[chars[1]] ?? 0);
  if (value.endsWith('十')) return (chineseNumberMap[chars[0]] ?? 1) * 10;
  if (value.includes('十')) {
    const [tens, ones] = value.split('十');
    return (chineseNumberMap[tens] ?? 1) * 10 + (chineseNumberMap[ones] ?? 0);
  }

  return chars.reduce((total, char) => total * 10 + (chineseNumberMap[char] ?? 0), 0);
}

function toClock(date: Date): string {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}
