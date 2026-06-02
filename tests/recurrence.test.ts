import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '../src/types/domain';
import { buildRecurrenceRule, expandEventInstances } from '../src/utils/recurrence';

describe('recurrence utilities', () => {
  it('expands weekly RRULE occurrences with rrule.js', () => {
    const start = new Date('2026-05-13T09:00:00+08:00').getTime();
    const event: CalendarEvent = {
      id: 'evt_test',
      title: '周会',
      description: '',
      startTime: start,
      endTime: start + 60 * 60_000,
      allDay: false,
      recurrence: buildRecurrenceRule('weekly', start),
      recurrenceExceptions: [],
      reminders: [15],
      color: 'blue',
      createdAt: start,
      updatedAt: start
    };

    const instances = expandEventInstances([event], new Date('2026-05-13T00:00:00+08:00'), new Date('2026-05-31T23:59:59+08:00'));

    expect(instances).toHaveLength(3);
    expect(instances.every((instance) => instance.recurring)).toBe(true);
  });

  it('honors recurrence exception dates', () => {
    const start = new Date('2026-05-13T09:00:00+08:00').getTime();
    const event: CalendarEvent = {
      id: 'evt_exception',
      title: '每日站会',
      description: '',
      startTime: start,
      endTime: start + 30 * 60_000,
      allDay: false,
      recurrence: buildRecurrenceRule('daily', start),
      recurrenceExceptions: ['2026-05-14'],
      reminders: [],
      color: 'green',
      createdAt: start,
      updatedAt: start
    };

    const instances = expandEventInstances([event], new Date('2026-05-13T00:00:00+08:00'), new Date('2026-05-15T23:59:59+08:00'));

    expect(instances.map((instance) => instance.occurrenceDate)).toEqual(['2026-05-13', '2026-05-15']);
  });
});
