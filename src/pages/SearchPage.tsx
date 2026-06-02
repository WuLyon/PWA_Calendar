import { CalendarDays, NotebookText, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppStore } from '../stores/appStore';
import { formatDateCN, formatTimeRange } from '../utils/date';
import { expandEventInstances } from '../utils/recurrence';

const historyKey = 'searchHistory';

export function SearchPage() {
  const events = useAppStore((state) => state.events);
  const notes = useAppStore((state) => state.notes);
  const query = useAppStore((state) => state.searchQuery);
  const setSearchQuery = useAppStore((state) => state.setSearchQuery);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const setSelectedDate = useAppStore((state) => state.setSelectedDate);
  const setVisibleMonth = useAppStore((state) => state.setVisibleMonth);
  const [history, setHistory] = useState<string[]>(() => readHistory());

  const normalized = query.trim().toLowerCase();
  const instances = useMemo(() => {
    const rangeStart = new Date(Date.now() - 365 * 24 * 60 * 60_000);
    const rangeEnd = new Date(Date.now() + 365 * 24 * 60 * 60_000);
    return expandEventInstances(events, rangeStart, rangeEnd);
  }, [events]);

  const results = useMemo(() => {
    if (!normalized) return { events: [], notes: [] };

    return {
      events: instances.filter((event) => `${event.title} ${event.description} ${event.location ?? ''}`.toLowerCase().includes(normalized)),
      notes: notes.filter((note) => `${note.title} ${note.content} ${note.tags.join(' ')}`.toLowerCase().includes(normalized))
    };
  }, [instances, normalized, notes]);

  function commitSearch(nextQuery = query) {
    const value = nextQuery.trim();
    if (!value) return;
    const next = [value, ...history.filter((item) => item !== value)].slice(0, 10);
    setHistory(next);
    localStorage.setItem(historyKey, JSON.stringify(next));
  }

  function openEvent(time: number) {
    const date = new Date(time);
    setSelectedDate(date);
    setVisibleMonth(date);
    setActiveTab('calendar');
  }

  return (
    <section className="page search-page" aria-labelledby="search-title">
      <div className="page-toolbar">
        <div>
          <p className="eyebrow">Search</p>
          <h1 id="search-title">全局搜索</h1>
        </div>
      </div>

      <label className="global-search">
        <Search size={22} />
        <input
          autoFocus
          value={query}
          onChange={(event) => setSearchQuery(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && commitSearch()}
          placeholder="搜索日程、便签、地点或标签"
        />
        {query && (
          <button className="icon-button" type="button" onClick={() => setSearchQuery('')} aria-label="清空搜索">
            <X size={18} />
          </button>
        )}
      </label>

      {!normalized && history.length > 0 && (
        <section className="search-history" aria-label="搜索历史">
          <div className="section-heading">
            <h2>最近搜索</h2>
            <button className="button ghost compact" type="button" onClick={() => clearHistory(setHistory)}>
              清除
            </button>
          </div>
          <div className="chip-row">
            {history.map((item) => (
              <button
                className="choice-chip"
                type="button"
                key={item}
                onClick={() => {
                  setSearchQuery(item);
                  commitSearch(item);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </section>
      )}

      {normalized && (
        <div className="search-results">
          <section aria-labelledby="event-results">
            <div className="section-heading">
              <h2 id="event-results">日程</h2>
              <span className="count-pill">{results.events.length}</span>
            </div>
            {results.events.length === 0 ? (
              <div className="empty-state">没有匹配的日程。</div>
            ) : (
              <div className="result-list">
                {results.events.map((event) => (
                  <button className="result-item" key={event.instanceId} type="button" onClick={() => openEvent(event.instanceStartTime)}>
                    <CalendarDays size={20} />
                    <span>
                      <strong>{event.title}</strong>
                      <small>
                        {formatDateCN(event.instanceStartTime)} · {formatTimeRange(event.instanceStartTime, event.instanceEndTime, event.allDay)}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="note-results">
            <div className="section-heading">
              <h2 id="note-results">便签</h2>
              <span className="count-pill">{results.notes.length}</span>
            </div>
            {results.notes.length === 0 ? (
              <div className="empty-state">没有匹配的便签。</div>
            ) : (
              <div className="result-list">
                {results.notes.map((note) => (
                  <button className="result-item" key={note.id} type="button" onClick={() => setActiveTab('notes')}>
                    <NotebookText size={20} />
                    <span>
                      <strong>{note.title}</strong>
                      <small>{note.content.slice(0, 80)}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

function readHistory(): string[] {
  try {
    return JSON.parse(localStorage.getItem(historyKey) ?? '[]') as string[];
  } catch {
    return [];
  }
}

function clearHistory(setHistory: (history: string[]) => void) {
  localStorage.removeItem(historyKey);
  setHistory([]);
}
