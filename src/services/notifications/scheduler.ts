import type { EventInstance } from '../../types/domain';
import { formatDateCN, formatTimeRange } from '../../utils/date';

const timers = new Map<string, number>();

export function scheduleEventNotifications(instances: EventInstance[]): void {
  clearScheduledNotifications();

  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const now = Date.now();
  const horizon = now + 24 * 60 * 60_000;

  for (const event of instances) {
    for (const reminder of event.reminders) {
      const notifyAt = event.instanceStartTime - reminder * 60_000;
      if (notifyAt <= now || notifyAt > horizon) continue;

      const timerKey = `${event.instanceId}_${reminder}`;
      const timeout = window.setTimeout(() => {
        void showEventNotification(event);
      }, notifyAt - now);

      timers.set(timerKey, timeout);
    }
  }
}

export function clearScheduledNotifications(): void {
  timers.forEach((timer) => window.clearTimeout(timer));
  timers.clear();
}

async function showEventNotification(event: EventInstance): Promise<void> {
  const bodyParts = [formatDateCN(event.instanceStartTime), formatTimeRange(event.instanceStartTime, event.instanceEndTime, event.allDay)];
  if (event.location) bodyParts.push(event.location);

  const options: NotificationOptions = {
    body: bodyParts.join(' · '),
    tag: event.instanceId,
    data: {
      url: `/?event=${event.originalEventId}&date=${event.occurrenceDate}`
    }
  };

  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(event.title, options);
    return;
  }

  new Notification(event.title, options);
}
