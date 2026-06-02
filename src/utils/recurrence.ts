import { Frequency, RRule, rrulestr } from 'rrule';
import type { CalendarEvent, EventInstance, RepeatPreset } from '../types/domain';
import { isoDateKey } from './date';

const frequencyMap: Record<Exclude<RepeatPreset, 'none'>, Frequency> = {
  daily: RRule.DAILY,
  weekly: RRule.WEEKLY,
  monthly: RRule.MONTHLY,
  yearly: RRule.YEARLY
};

export function buildRecurrenceRule(preset: RepeatPreset, startTime: number): string | undefined {
  if (preset === 'none') return undefined;

  const rule = new RRule({
    freq: frequencyMap[preset],
    dtstart: new Date(startTime),
    interval: 1
  });

  return rule.toString();
}

export function inferRepeatPreset(recurrence?: string): RepeatPreset {
  if (!recurrence) return 'none';
  if (recurrence.includes('FREQ=DAILY')) return 'daily';
  if (recurrence.includes('FREQ=WEEKLY')) return 'weekly';
  if (recurrence.includes('FREQ=MONTHLY')) return 'monthly';
  if (recurrence.includes('FREQ=YEARLY')) return 'yearly';
  return 'none';
}

export function expandEventInstances(events: CalendarEvent[], rangeStart: Date, rangeEnd: Date): EventInstance[] {
  const start = rangeStart.getTime();
  const end = rangeEnd.getTime();

  return events
    .flatMap((event) => expandSingleEvent(event, start, end))
    .sort((a, b) => a.instanceStartTime - b.instanceStartTime);
}

function expandSingleEvent(event: CalendarEvent, rangeStart: number, rangeEnd: number): EventInstance[] {
  if (event.deletedAt) return [];

  const duration = Math.max(event.endTime - event.startTime, 30 * 60_000);

  if (!event.recurrence) {
    const overlaps = event.startTime <= rangeEnd && event.endTime >= rangeStart;
    return overlaps ? [toInstance(event, event.startTime, event.endTime, false)] : [];
  }

  try {
    const rule = rrulestr(event.recurrence, {
      dtstart: new Date(event.startTime)
    });
    const occurrences = rule.between(new Date(rangeStart - duration), new Date(rangeEnd), true);

    return occurrences
      .filter((occurrence) => !event.recurrenceExceptions.includes(isoDateKey(occurrence)))
      .map((occurrence) => {
        const instanceStart = occurrence.getTime();
        return toInstance(event, instanceStart, instanceStart + duration, true);
      })
      .filter((instance) => instance.instanceStartTime <= rangeEnd && instance.instanceEndTime >= rangeStart);
  } catch (error) {
    console.warn('Failed to parse RRULE', error);
    return [];
  }
}

function toInstance(event: CalendarEvent, start: number, end: number, recurring: boolean): EventInstance {
  return {
    ...event,
    instanceId: recurring ? `${event.id}_${isoDateKey(start)}_${start}` : event.id,
    originalEventId: event.id,
    instanceStartTime: start,
    instanceEndTime: end,
    occurrenceDate: isoDateKey(start),
    recurring
  };
}
