import type { ParsedNote } from '../../types/domain';

export function extractLocation(text: string): string | undefined {
  const location = text.match(/在([^，。,.]+?)(?:开会|讨论|见面|会面|上课|吃饭|面试|复盘|汇报|$)/);
  return location?.[1]?.trim();
}

export function cleanEventTitle(text: string, matchedTime: string[], location?: string): string {
  let title = text;

  for (const part of matchedTime) {
    title = title.replace(part, '');
  }

  if (location) {
    title = title.replace(`在${location}`, '');
  }

  title = title
    .replace(/^(提醒我|提醒|日程|安排|待办|要做|必须|记得)/, '')
    .replace(/(有个会|有会议)/, '开会')
    .replace(/[，。,.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!title || title === '会' || title === '个会') return '开会';
  return title.slice(0, 50);
}

export function createParsedNote(text: string, confidence = 0.72): ParsedNote {
  const content = text.replace(/^(记得|记录|备忘|便签|笔记)/, '').trim() || text;
  return {
    type: 'note',
    title: content.slice(0, 18),
    content,
    confidence,
    rawText: text
  };
}
