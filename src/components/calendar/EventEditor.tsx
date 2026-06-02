import { Bell, CalendarClock, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import type { CalendarEvent, EventColor, RepeatPreset } from '../../types/domain';
import { buildRecurrenceRule, inferRepeatPreset } from '../../utils/recurrence';
import { formatDateCN, mergeDateAndTime, toInputDate, toInputTime } from '../../utils/date';

interface EventEditorProps {
  event: CalendarEvent | null;
  open: boolean;
  onClose: () => void;
  onSave: (event: CalendarEvent) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

const colors: EventColor[] = ['blue', 'green', 'purple', 'orange', 'red', 'gray'];
const reminderOptions = [5, 15, 30, 60, 1440];
const repeatOptions: Array<{ value: RepeatPreset; label: string }> = [
  { value: 'none', label: '一次性' },
  { value: 'daily', label: '每天' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
  { value: 'yearly', label: '每年' }
];

export function EventEditor({ event, open, onClose, onSave, onDelete }: EventEditorProps) {
  const [draft, setDraft] = useState<CalendarEvent | null>(event);
  const [repeat, setRepeat] = useState<RepeatPreset>('none');

  useEffect(() => {
    setDraft(event);
    setRepeat(inferRepeatPreset(event?.recurrence));
  }, [event]);

  const dateLabel = useMemo(() => (draft ? formatDateCN(draft.startTime) : ''), [draft]);

  if (!draft) return null;

  const startDate = toInputDate(draft.startTime);
  const startTime = toInputTime(draft.startTime);
  const endDate = toInputDate(draft.endTime);
  const endTime = toInputTime(draft.endTime);

  function update(patch: Partial<CalendarEvent>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }

  function updateDateTime(nextDate: string, nextStart: string, nextEndDate = endDate, nextEnd = endTime) {
    const start = mergeDateAndTime(nextDate, nextStart);
    const end = mergeDateAndTime(nextEndDate, nextEnd);
    update({
      startTime: start,
      endTime: Math.max(end, start + 30 * 60_000)
    });
  }

  async function handleSave() {
    const current = draft;
    if (!current || !current.title.trim()) return;
    const next: CalendarEvent = {
      ...current,
      title: current.title.trim(),
      recurrence: buildRecurrenceRule(repeat, current.startTime)
    };
    await onSave(next);
    onClose();
  }

  async function handleDelete() {
    const current = draft;
    if (!current?.id || !onDelete) return;
    await onDelete(current.id);
    onClose();
  }

  return (
    <Modal
      open={open}
      title={draft.title ? '编辑日程' : '新建日程'}
      onClose={onClose}
      footer={
        <>
          {onDelete && (
            <button className="button ghost danger" type="button" onClick={handleDelete}>
              <Trash2 size={18} />
              删除
            </button>
          )}
          <button className="button primary" type="button" onClick={handleSave} disabled={!draft.title.trim()}>
            保存日程
          </button>
        </>
      }
    >
      <form className="form-grid" onSubmit={(event) => event.preventDefault()}>
        <label className="field full">
          <span>标题</span>
          <input value={draft.title} maxLength={50} onChange={(event) => update({ title: event.target.value })} placeholder="例如：产品评审会" />
        </label>

        <label className="switch-line full">
          <input type="checkbox" checked={draft.allDay} onChange={(event) => update({ allDay: event.target.checked })} />
          <span>全天事件</span>
        </label>

        <label className="field">
          <span>日期</span>
          <input type="date" value={startDate} onChange={(event) => updateDateTime(event.target.value, startTime)} />
        </label>
        <label className="field">
          <span>开始</span>
          <input type="time" value={startTime} disabled={draft.allDay} onChange={(event) => updateDateTime(startDate, event.target.value)} />
        </label>
        <label className="field">
          <span>结束日期</span>
          <input type="date" value={endDate} onChange={(event) => updateDateTime(startDate, startTime, event.target.value, endTime)} />
        </label>
        <label className="field">
          <span>结束</span>
          <input type="time" value={endTime} disabled={draft.allDay} onChange={(event) => updateDateTime(startDate, startTime, endDate, event.target.value)} />
        </label>

        <label className="field full">
          <span>重复规则</span>
          <select value={repeat} onChange={(event) => setRepeat(event.target.value as RepeatPreset)}>
            {repeatOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="field full">
          <legend>
            <Bell size={16} />
            提醒
          </legend>
          <div className="chip-row">
            {reminderOptions.map((minutes) => (
              <label key={minutes} className={`choice-chip ${draft.reminders.includes(minutes) ? 'is-active' : ''}`}>
                <input
                  type="checkbox"
                  checked={draft.reminders.includes(minutes)}
                  onChange={(event) => {
                    update({
                      reminders: event.target.checked ? [...draft.reminders, minutes] : draft.reminders.filter((item) => item !== minutes)
                    });
                  }}
                />
                {minutes >= 1440 ? '1天前' : `${minutes}分钟前`}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field full">
          <span>地点</span>
          <input value={draft.location ?? ''} onChange={(event) => update({ location: event.target.value })} placeholder="会议室、地址或线上链接" />
        </label>

        <fieldset className="field full">
          <legend>颜色</legend>
          <div className="swatch-row">
            {colors.map((color) => (
              <button
                key={color}
                className={`swatch color-${color} ${draft.color === color ? 'is-active' : ''}`}
                type="button"
                aria-label={`选择${color}颜色`}
                onClick={() => update({ color })}
              />
            ))}
          </div>
        </fieldset>

        <label className="field full">
          <span>备注</span>
          <textarea value={draft.description} rows={4} onChange={(event) => update({ description: event.target.value })} placeholder={`${dateLabel} 的补充信息`} />
        </label>

        <p className="form-hint full">
          <CalendarClock size={16} />
          重复规则由 rrule.js 生成，后续可扩展到“每月最后一个周五”等高级规则。
        </p>
      </form>
    </Modal>
  );
}
