export type AppTab = 'calendar' | 'notes' | 'search' | 'settings';

export type CalendarViewMode = 'month' | 'week' | 'day';

export type EventColor = 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'gray';

export type RepeatPreset = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  startTime: number;
  endTime: number;
  allDay: boolean;
  recurrence?: string;
  recurrenceExceptions: string[];
  reminders: number[];
  location?: string;
  color: EventColor;
  categoryId?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface EventInstance extends CalendarEvent {
  instanceId: string;
  originalEventId: string;
  instanceStartTime: number;
  instanceEndTime: number;
  occurrenceDate: string;
  recurring: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  tags: string[];
  linkedEventId?: string;
  pinned: boolean;
  archived: boolean;
  deletedAt?: number;
}

export interface Tag {
  id: string;
  name: string;
  color: EventColor;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface SyncQueueItem {
  id: string;
  type: 'event' | 'note' | 'tag' | 'settings';
  action: 'create' | 'update' | 'delete';
  payload: object;
  timestamp: number;
  retryCount: number;
  status: 'pending' | 'syncing' | 'failed';
}

export interface SettingRecord<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
}

export interface AppSettings {
  notificationsEnabled: boolean;
  voiceEnabled: boolean;
  defaultReminder: number;
  theme: 'system' | 'light' | 'dark';
  weekStartsOn: 0 | 1;
  defaultEventDuration: number;
  language: 'system' | 'zh-CN' | 'en-US';
  voiceTimeoutSeconds: number;
  autoCreateFromVoice: boolean;
  iosInstallGuideDismissed: boolean;
}

export interface PermissionStatusInfo {
  deviceType: 'ios' | 'android' | 'desktop';
  standaloneMode: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  pushSupported: boolean;
  canReceivePush: boolean;
}

export interface ParsedEvent {
  type: 'event';
  title: string;
  startDate?: Date;
  startTime?: string;
  endTime?: string;
  duration?: number;
  location?: string;
  description?: string;
  reminder?: number;
  color?: EventColor;
  confidence: number;
  rawText: string;
}

export interface ParsedNote {
  type: 'note';
  content: string;
  title?: string;
  confidence: number;
  rawText: string;
}

export type ParsedVoiceInput = ParsedEvent | ParsedNote;

export interface SearchResult {
  events: EventInstance[];
  notes: Note[];
}
