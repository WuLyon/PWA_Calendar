import { ChevronLeft, ChevronRight, Plus, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EventCard } from '../components/calendar/EventCard';
import { EventEditor } from '../components/calendar/EventEditor';
import { createBlankEvent, useAppStore } from '../stores/appStore';
import type { CalendarEvent, EventInstance } from '../types/domain';
import { addDays, addMonths, endOfDay, endOfMonth, endOfWeek, formatDateCN, formatMonthTitle, getMonthMatrix, getWeekDays, sameDay, startOfDay, startOfMonth, startOfWeek } from '../utils/date';
import { expandEventInstances } from '../utils/recurrence';

export function CalendarPage() {
  const events = useAppStore((state) => state.events);
  const settings = useAppStore((state) => state.settings);
  const selectedDate = useAppStore((state) => state.selectedDate);
  const visibleMonth = useAppStore((state) => state.visibleMonth);
  const calendarView = useAppStore((state) => state.calendarView);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const setVisibleMonth = useAppStore((state) => state.setVisibleMonth);
  const setCalendarView = useAppStore((state) => state.setCalendarView);
  const upsertEvent = useAppStore((state) => state.upsertEvent);
  const removeEvent = useAppStore((state) => state.removeEvent);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const monthDays = useMemo(() => getMonthMatrix(visibleMonth, settings.weekStartsOn), [settings.weekStartsOn, visibleMonth]);
  const rangeStart = calendarView === 'month' ? startOfWeek(startOfMonth(visibleMonth), settings.weekStartsOn) : calendarView === 'week' ? startOfWeek(selectedDate, settings.weekStartsOn) : startOfDay(selectedDate);
  const rangeEnd = calendarView === 'month' ? endOfWeek(endOfMonth(visibleMonth), settings.weekStartsOn) : calendarView === 'week' ? endOfWeek(selectedDate, settings.weekStartsOn) : endOfDay(selectedDate);
  const instances = useMemo(() => expandEventInstances(events, rangeStart, rangeEnd), [events, rangeEnd, rangeStart]);
  const selectedDayEvents = instances.filter((event) => sameDay(event.instanceStartTime, selectedDate));
  const weekDays = getWeekDays(settings.weekStartsOn);

  function openCreate(date = selectedDate) {
    setEditingEvent(createBlankEvent(date, settings));
  }

  function openEdit(instance: EventInstance) {
    const source = events.find((event) => event.id === instance.originalEventId);
    if (source) setEditingEvent(source);
  }

  async function handleSave(event: CalendarEvent) {
    const action = events.some((item) => item.id === event.id) ? 'update' : 'create';
    await upsertEvent(event, action);
  }

  function goPrevious() {
    if (calendarView === 'month') setVisibleMonth(addMonths(visibleMonth, -1));
    if (calendarView === 'week') setSelectedDate(addDays(selectedDate, -7));
    if (calendarView === 'day') setSelectedDate(addDays(selectedDate, -1));
  }

  function goNext() {
    if (calendarView === 'month') setVisibleMonth(addMonths(visibleMonth, 1));
    if (calendarView === 'week') setSelectedDate(addDays(selectedDate, 7));
    if (calendarView === 'day') setSelectedDate(addDays(selectedDate, 1));
  }

  function goToday() {
    const today = new Date();
    setSelectedDate(today);
    setVisibleMonth(today);
  }

  return (
    <section className="page calendar-page" aria-labelledby="calendar-title">
      <div className="page-toolbar">
        <div>
          <p className="eyebrow">Calendar</p>
          <h1 id="calendar-title">{calendarView === 'month' ? formatMonthTitle(visibleMonth) : formatDateCN(selectedDate)}</h1>
        </div>
        <div className="toolbar-actions">
          <div className="segmented" role="group" aria-label="日历视图">
            {(['month', 'week', 'day'] as const).map((view) => (
              <button key={view} type="button" className={calendarView === view ? 'is-active' : ''} onClick={() => setCalendarView(view)}>
                {view === 'month' ? '月' : view === 'week' ? '周' : '日'}
              </button>
            ))}
          </div>
          <button className="icon-button" type="button" onClick={goPrevious} aria-label="上一段时间">
            <ChevronLeft size={20} />
          </button>
          <button className="button ghost compact" type="button" onClick={goToday}>
            <RotateCcw size={16} />
            今天
          </button>
          <button className="icon-button" type="button" onClick={goNext} aria-label="下一段时间">
            <ChevronRight size={20} />
          </button>
          <button className="button primary compact" type="button" onClick={() => openCreate()}>
            <Plus size={18} />
            日程
          </button>
        </div>
      </div>

      {calendarView === 'month' && (
        <div className="calendar-grid" role="grid" aria-label="月视图日历">
          {weekDays.map((day) => (
            <div className="weekday" key={day}>
              {day}
            </div>
          ))}
          {monthDays.map((day) => {
            const dayEvents = instances.filter((event) => sameDay(event.instanceStartTime, day));
            const isSelected = sameDay(day, selectedDate);
            const inMonth = day.getMonth() === visibleMonth.getMonth();
            return (
              <button
                className={`day-cell ${isSelected ? 'is-selected' : ''} ${inMonth ? '' : 'is-muted'}`}
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDate(day)}
                onDoubleClick={() => openCreate(day)}
                role="gridcell"
                aria-selected={isSelected}
              >
                <span className="day-number">{day.getDate()}</span>
                <span className="event-dots">
                  {dayEvents.slice(0, 4).map((event) => (
                    <span key={event.instanceId} className={`dot color-${event.color}`} />
                  ))}
                </span>
                {dayEvents.length > 0 && <span className="day-count">{dayEvents.length}</span>}
              </button>
            );
          })}
        </div>
      )}

      {calendarView === 'week' && <WeekView selectedDate={selectedDate} events={instances} weekStartsOn={settings.weekStartsOn} onSelect={setSelectedDate} onEdit={openEdit} />}
      {calendarView === 'day' && <DayView selectedDate={selectedDate} events={selectedDayEvents} onEdit={openEdit} />}

      <section className="agenda-band" aria-labelledby="agenda-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{formatDateCN(selectedDate)}</p>
            <h2 id="agenda-title">当天安排</h2>
          </div>
          <button className="button ghost compact" type="button" onClick={() => openCreate(selectedDate)}>
            <Plus size={16} />
            添加
          </button>
        </div>

        {selectedDayEvents.length === 0 ? (
          <div className="empty-state">这一天还没有日程。</div>
        ) : (
          <div className="event-list">
            {selectedDayEvents.map((event) => (
              <EventCard key={event.instanceId} event={event} onClick={() => openEdit(event)} />
            ))}
          </div>
        )}
      </section>

      <EventEditor event={editingEvent} open={Boolean(editingEvent)} onClose={() => setEditingEvent(null)} onSave={handleSave} onDelete={editingEvent && events.some((event) => event.id === editingEvent.id) ? removeEvent : undefined} />
    </section>
  );
}

function WeekView({ selectedDate, events, weekStartsOn, onSelect, onEdit }: { selectedDate: Date; events: EventInstance[]; weekStartsOn: 0 | 1; onSelect: (date: Date) => void; onEdit: (event: EventInstance) => void }) {
  const start = startOfWeek(selectedDate, weekStartsOn);
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index));

  return (
    <div className="week-view">
      {days.map((day) => {
        const dayEvents = events.filter((event) => sameDay(event.instanceStartTime, day));
        return (
          <section className={`week-column ${sameDay(day, selectedDate) ? 'is-selected' : ''}`} key={day.toISOString()}>
            <button className="week-day-heading" type="button" onClick={() => onSelect(day)}>
              <span>{formatDateCN(day)}</span>
              <strong>{day.getDate()}</strong>
            </button>
            <div className="week-events">
              {dayEvents.map((event) => (
                <EventCard key={event.instanceId} event={event} onClick={() => onEdit(event)} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function DayView({ selectedDate, events, onEdit }: { selectedDate: Date; events: EventInstance[]; onEdit: (event: EventInstance) => void }) {
  return (
    <div className="day-view" aria-label={`${formatDateCN(selectedDate)} 日视图`}>
      {Array.from({ length: 24 }, (_, hour) => {
        const hourEvents = events.filter((event) => new Date(event.instanceStartTime).getHours() === hour || event.allDay);
        return (
          <div className="time-row" key={hour}>
            <span className="time-label">{hour.toString().padStart(2, '0')}:00</span>
            <div className="time-events">
              {hourEvents.map((event) => (
                <EventCard key={`${hour}_${event.instanceId}`} event={event} onClick={() => onEdit(event)} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
