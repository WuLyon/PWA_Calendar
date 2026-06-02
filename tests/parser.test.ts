import { describe, expect, it } from 'vitest';
import { parseVoiceInput } from '../src/services/parser';

const base = new Date('2026-05-13T10:00:00+08:00');

describe('voice parser', () => {
  it('parses a simple meeting reminder', () => {
    const parsed = parseVoiceInput('明天上午九点开会', base);

    expect(parsed.type).toBe('event');
    if (parsed.type === 'event') {
      expect(parsed.title).toBe('开会');
      expect(parsed.startTime).toBe('09:00');
      expect(parsed.startDate?.getDate()).toBe(14);
    }
  });

  it('extracts location and topic', () => {
    const parsed = parseVoiceInput('下周三下午两点在会议室A讨论方案', base);

    expect(parsed.type).toBe('event');
    if (parsed.type === 'event') {
      expect(parsed.title).toBe('讨论方案');
      expect(parsed.location).toBe('会议室A');
      expect(parsed.startTime).toBe('14:00');
    }
  });

  it('keeps plain reminders as notes when no time is present', () => {
    const parsed = parseVoiceInput('记得买牛奶和鸡蛋', base);

    expect(parsed.type).toBe('note');
    if (parsed.type === 'note') {
      expect(parsed.content).toBe('买牛奶和鸡蛋');
    }
  });

  it('normalizes colloquial meeting text', () => {
    const parsed = parseVoiceInput('下午三点半有个会', base);

    expect(parsed.type).toBe('event');
    if (parsed.type === 'event') {
      expect(parsed.title).toBe('开会');
      expect(parsed.startTime).toBe('15:30');
    }
  });
});
