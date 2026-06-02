import { create } from 'zustand';
import type { AppSettings, AppTab, CalendarEvent, CalendarViewMode, Note, ParsedEvent, ParsedNote, Tag } from '../types/domain';
import { defaultSettings, deleteEvent, deleteNote, deleteTag, getEvents, getNotes, getSettings, getTags, saveEvent, saveNote, saveSettings, saveTag } from '../services/db/repository';
import { buildRecurrenceRule, inferRepeatPreset } from '../utils/recurrence';
import { createId } from '../utils/id';
import { mergeDateAndTime, toInputDate } from '../utils/date';

interface AppState {
  initialized: boolean;
  activeTab: AppTab;
  calendarView: CalendarViewMode;
  selectedDate: Date;
  visibleMonth: Date;
  searchQuery: string;
  events: CalendarEvent[];
  notes: Note[];
  tags: Tag[];
  settings: AppSettings;
  initialize: () => Promise<void>;
  setActiveTab: (tab: AppTab) => void;
  setCalendarView: (view: CalendarViewMode) => void;
  setSelectedDate: (date: Date) => void;
  setVisibleMonth: (date: Date) => void;
  setSearchQuery: (query: string) => void;
  upsertEvent: (event: CalendarEvent, action?: 'create' | 'update') => Promise<void>;
  removeEvent: (id: string) => Promise<void>;
  upsertNote: (note: Note, action?: 'create' | 'update') => Promise<void>;
  removeNote: (id: string) => Promise<void>;
  toggleNotePin: (id: string) => Promise<void>;
  upsertTag: (tag: Tag, action?: 'create' | 'update') => Promise<void>;
  removeTag: (id: string) => Promise<void>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  createEventFromVoice: (parsed: ParsedEvent) => Promise<void>;
  createNoteFromVoice: (parsed: ParsedNote) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  activeTab: 'calendar',
  calendarView: 'month',
  selectedDate: new Date(),
  visibleMonth: new Date(),
  searchQuery: '',
  events: [],
  notes: [],
  tags: [],
  settings: defaultSettings,

  initialize: async () => {
    const [events, notes, tags, settings] = await Promise.all([getEvents(), getNotes(), getTags(), getSettings()]);
    set({
      events,
      notes,
      tags,
      settings: readLocalSettings(settings),
      initialized: true
    });
  },

  setActiveTab: (activeTab) => set({ activeTab }),
  setCalendarView: (calendarView) => set({ calendarView }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  setVisibleMonth: (visibleMonth) => set({ visibleMonth }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  upsertEvent: async (event, action = event.createdAt === event.updatedAt ? 'create' : 'update') => {
    const next = { ...event, updatedAt: Date.now() };
    await saveEvent(next, action);
    set((state) => ({
      events: state.events.some((item) => item.id === next.id)
        ? state.events.map((item) => (item.id === next.id ? next : item))
        : [...state.events, next]
    }));
  },

  removeEvent: async (id) => {
    await deleteEvent(id);
    set((state) => ({ events: state.events.filter((event) => event.id !== id) }));
  },

  upsertNote: async (note, action = note.createdAt === note.updatedAt ? 'create' : 'update') => {
    const next = { ...note, updatedAt: Date.now() };
    await saveNote(next, action);
    set((state) => ({
      notes: state.notes.some((item) => item.id === next.id)
        ? state.notes.map((item) => (item.id === next.id ? next : item))
        : [...state.notes, next]
    }));
  },

  removeNote: async (id) => {
    await deleteNote(id);
    set((state) => ({ notes: state.notes.filter((note) => note.id !== id) }));
  },

  toggleNotePin: async (id) => {
    const note = get().notes.find((item) => item.id === id);
    if (!note) return;
    await get().upsertNote({ ...note, pinned: !note.pinned }, 'update');
  },

  upsertTag: async (tag, action = tag.createdAt === tag.updatedAt ? 'create' : 'update') => {
    const next = { ...tag, updatedAt: Date.now() };
    await saveTag(next, action);
    set((state) => ({
      tags: state.tags.some((item) => item.id === next.id) ? state.tags.map((item) => (item.id === next.id ? next : item)) : [...state.tags, next]
    }));
  },

  removeTag: async (id) => {
    await deleteTag(id);
    set((state) => ({ tags: state.tags.filter((tag) => tag.id !== id) }));
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    writeLocalSettings(next);
    await saveSettings(next);
    set({ settings: next });
  },

  createEventFromVoice: async (parsed) => {
    const settings = get().settings;
    const startDate = parsed.startDate ?? new Date();
    const dateInput = toInputDate(startDate);
    const start = mergeDateAndTime(dateInput, parsed.startTime ?? '09:00');
    const duration = parsed.duration ?? settings.defaultEventDuration;
    const now = Date.now();
    const event: CalendarEvent = {
      id: createId('evt'),
      title: parsed.title || '新日程',
      description: parsed.description ?? parsed.rawText,
      startTime: start,
      endTime: start + duration * 60_000,
      allDay: false,
      recurrence: undefined,
      recurrenceExceptions: [],
      reminders: [parsed.reminder ?? settings.defaultReminder],
      location: parsed.location,
      color: parsed.color ?? 'blue',
      createdAt: now,
      updatedAt: now
    };

    await get().upsertEvent(event, 'create');
    set({ activeTab: 'calendar', selectedDate: new Date(start), visibleMonth: new Date(start) });
  },

  createNoteFromVoice: async (parsed) => {
    const now = Date.now();
    const note: Note = {
      id: createId('note'),
      title: parsed.title || '无标题便签',
      content: parsed.content,
      createdAt: now,
      updatedAt: now,
      tags: [],
      pinned: false,
      archived: false
    };

    await get().upsertNote(note, 'create');
    set({ activeTab: 'notes' });
  }
}));

export function createBlankEvent(selectedDate = new Date(), settings = defaultSettings): CalendarEvent {
  const date = toInputDate(selectedDate);
  const start = mergeDateAndTime(date, '09:00');
  const now = Date.now();
  return {
    id: createId('evt'),
    title: '',
    description: '',
    startTime: start,
    endTime: start + settings.defaultEventDuration * 60_000,
    allDay: false,
    recurrence: buildRecurrenceRule('none', start),
    recurrenceExceptions: [],
    reminders: [settings.defaultReminder],
    color: 'blue',
    createdAt: now,
    updatedAt: now
  };
}

export function createBlankNote(): Note {
  const now = Date.now();
  return {
    id: createId('note'),
    title: '',
    content: '',
    createdAt: now,
    updatedAt: now,
    tags: [],
    pinned: false,
    archived: false
  };
}

export { inferRepeatPreset };

function readLocalSettings(settings: AppSettings): AppSettings {
  return {
    ...settings,
    theme: (localStorage.getItem('theme') as AppSettings['theme']) ?? settings.theme,
    language: (localStorage.getItem('language') as AppSettings['language']) ?? settings.language
  };
}

function writeLocalSettings(settings: AppSettings): void {
  localStorage.setItem('theme', settings.theme);
  localStorage.setItem('language', settings.language);
  localStorage.setItem('lastSyncTime', String(Date.now()));
}
