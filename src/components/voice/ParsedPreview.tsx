import { CalendarDays, Clock, MapPin, NotebookText } from 'lucide-react';
import type { ParsedVoiceInput } from '../../types/domain';
import { formatDateCN } from '../../utils/date';

interface ParsedPreviewProps {
  parsed: ParsedVoiceInput;
}

export function ParsedPreview({ parsed }: ParsedPreviewProps) {
  if (!parsed.rawText) {
    return <div className="parsed-preview empty-state">说出“明天上午九点开会”或“记得买牛奶”。</div>;
  }

  if (parsed.type === 'note') {
    return (
      <div className="parsed-preview">
        <NotebookText size={20} />
        <div>
          <strong>便签</strong>
          <p>{parsed.content}</p>
          <small>置信度 {Math.round(parsed.confidence * 100)}%</small>
        </div>
      </div>
    );
  }

  return (
    <div className="parsed-preview">
      <CalendarDays size={20} />
      <div>
        <strong>日程：{parsed.title}</strong>
        <p>
          <Clock size={14} />
          {parsed.startDate ? formatDateCN(parsed.startDate) : '今天'} {parsed.startTime ?? '09:00'}
        </p>
        {parsed.location && (
          <p>
            <MapPin size={14} />
            {parsed.location}
          </p>
        )}
        <small>置信度 {Math.round(parsed.confidence * 100)}%</small>
      </div>
    </div>
  );
}
