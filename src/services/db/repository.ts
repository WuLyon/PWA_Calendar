import type { AppSettings, CalendarEvent, Note, SettingRecord, SyncQueueItem, Tag } from '../../types/domain';
import { createId } from '../../utils/id';
import { db } from './schema';

export const defaultSettings: AppSettings = {
  notificationsEnabled: false,
  voiceEnabled: true,
  defaultReminder: 15,
  theme: 'system',
  weekStartsOn: 1,
  defaultEventDuration: 60,
  language: 'system',
  voiceTimeoutSeconds: 5,
  autoCreateFromVoice: false,
  iosInstallGuideDismissed: false
};

export async function getEvents(): Promise<CalendarEvent[]> {
  const events = await db.events.toArray();
  return events.filter((event) => !event.deletedAt);
}

export async function saveEvent(event: CalendarEvent, action: 'create' | 'update' = 'update'): Promise<void> {
  await db.transaction('rw', db.events, db.syncQueue, async () => {
    await db.events.put(event);
    await enqueueSync('event', action, event);
  });
}

export async function deleteEvent(id: string): Promise<void> {
  const event = await db.events.get(id);
  if (!event) return;
  const deleted = { ...event, deletedAt: Date.now(), updatedAt: Date.now() };
  await db.transaction('rw', db.events, db.syncQueue, async () => {
    await db.events.put(deleted);
    await enqueueSync('event', 'delete', deleted);
  });
}

export async function getNotes(): Promise<Note[]> {
  const notes = await db.notes.toArray();
  return notes.filter((note) => !note.deletedAt);
}

export async function saveNote(note: Note, action: 'create' | 'update' = 'update'): Promise<void> {
  await db.transaction('rw', db.notes, db.syncQueue, async () => {
    await db.notes.put(note);
    await enqueueSync('note', action, note);
  });
}

export async function deleteNote(id: string): Promise<void> {
  const note = await db.notes.get(id);
  if (!note) return;
  const deleted = { ...note, deletedAt: Date.now(), updatedAt: Date.now() };
  await db.transaction('rw', db.notes, db.syncQueue, async () => {
    await db.notes.put(deleted);
    await enqueueSync('note', 'delete', deleted);
  });
}

export async function getTags(): Promise<Tag[]> {
  const tags = await db.tags.toArray();
  return tags.filter((tag) => !tag.deletedAt);
}

export async function saveTag(tag: Tag, action: 'create' | 'update' = 'update'): Promise<void> {
  await db.transaction('rw', db.tags, db.syncQueue, async () => {
    await db.tags.put(tag);
    await enqueueSync('tag', action, tag);
  });
}

export async function deleteTag(id: string): Promise<void> {
  const tag = await db.tags.get(id);
  if (!tag) return;
  const deleted = { ...tag, deletedAt: Date.now(), updatedAt: Date.now() };
  await db.transaction('rw', db.tags, db.syncQueue, async () => {
    await db.tags.put(deleted);
    await enqueueSync('tag', 'delete', deleted);
  });
}

export async function getSettings(): Promise<AppSettings> {
  const records = await db.settings.toArray();
  return records.reduce<AppSettings>(
    (settings, record) => ({
      ...settings,
      [record.key]: record.value
    }),
    defaultSettings
  );
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const now = Date.now();
  const records = Object.entries(settings).map<SettingRecord>(([key, value]) => ({
    key,
    value,
    updatedAt: now
  }));
  await db.transaction('rw', db.settings, db.syncQueue, async () => {
    await db.settings.bulkPut(records);
    await enqueueSync('settings', 'update', settings);
  });
}

export async function getPendingSyncQueue(): Promise<SyncQueueItem[]> {
  return db.syncQueue.where('status').equals('pending').sortBy('timestamp');
}

async function enqueueSync(type: SyncQueueItem['type'], action: SyncQueueItem['action'], payload: object): Promise<void> {
  const item: SyncQueueItem = {
    id: createId('sync'),
    type,
    action,
    payload,
    timestamp: Date.now(),
    retryCount: 0,
    status: 'pending'
  };

  await db.syncQueue.add(item);
}
