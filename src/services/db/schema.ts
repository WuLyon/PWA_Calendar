import Dexie, { type Table } from 'dexie';
import type { CalendarEvent, Note, SettingRecord, SyncQueueItem, Tag } from '../../types/domain';

export class CalendarMemoDatabase extends Dexie {
  events!: Table<CalendarEvent, string>;
  notes!: Table<Note, string>;
  tags!: Table<Tag, string>;
  syncQueue!: Table<SyncQueueItem, string>;
  settings!: Table<SettingRecord, string>;

  constructor() {
    super('calendar_memo_pwa');

    this.version(1).stores({
      events: 'id, startTime, endTime, updatedAt, deletedAt, color',
      notes: 'id, updatedAt, pinned, archived, deletedAt, *tags, linkedEventId',
      tags: 'id, name, updatedAt, deletedAt',
      syncQueue: 'id, timestamp, status, type, action',
      settings: 'key, updatedAt'
    });
  }
}

export const db = new CalendarMemoDatabase();
