import { Clock, MapPin, Repeat } from 'lucide-react';
import type { EventInstance } from '../../types/domain';
import { formatTimeRange } from '../../utils/date';

interface EventCardProps {
  event: EventInstance;
  onClick?: () => void;
}

export function EventCard({ event, onClick }: EventCardProps) {
  return (
    <button className={`event-card color-${event.color}`} type="button" onClick={onClick}>
      <span className="event-color-bar" aria-hidden="true" />
      <span className="event-content">
        <span className="event-title-row">
          <strong>{event.title || '未命名日程'}</strong>
          {event.recurring && <Repeat size={14} aria-label="重复日程" />}
        </span>
        <span className="event-meta">
          <Clock size={14} aria-hidden="true" />
          {formatTimeRange(event.instanceStartTime, event.instanceEndTime, event.allDay)}
        </span>
        {event.location && (
          <span className="event-meta">
            <MapPin size={14} aria-hidden="true" />
            {event.location}
          </span>
        )}
      </span>
    </button>
  );
}
