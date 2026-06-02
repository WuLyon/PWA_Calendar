import { Bold, Italic, Link, List, Pin, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import type { CalendarEvent, Note, Tag } from '../../types/domain';

interface NoteEditorProps {
  note: Note | null;
  tags: Tag[];
  events: CalendarEvent[];
  open: boolean;
  onClose: () => void;
  onSave: (note: Note) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function NoteEditor({ note, tags, events, open, onClose, onSave, onDelete }: NoteEditorProps) {
  const [draft, setDraft] = useState<Note | null>(note);
  const [tagText, setTagText] = useState('');

  useEffect(() => {
    setDraft(note);
    setTagText(note?.tags.join('，') ?? '');
  }, [note]);

  const activeEvents = useMemo(() => events.filter((event) => !event.deletedAt), [events]);

  if (!draft) return null;

  function update(patch: Partial<Note>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }

  function appendMarkdown(markup: 'bold' | 'italic' | 'list' | 'link') {
    const current = draft;
    if (!current) return;
    const snippets = {
      bold: '**加粗文字**',
      italic: '*斜体文字*',
      list: '\n- 列表项',
      link: '[链接文字](https://)'
    };
    update({ content: `${current.content}${snippets[markup]}` });
  }

  async function handleSave() {
    const current = draft;
    if (!current || !current.content.trim()) return;
    const parsedTags = tagText
      .split(/[，,]/)
      .map((tag) => tag.trim())
      .filter(Boolean);

    const next: Note = {
      ...current,
      title: current.title.trim() || '无标题便签',
      content: current.content.trim(),
      tags: parsedTags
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
      title={draft.title ? '编辑便签' : '新建便签'}
      onClose={onClose}
      footer={
        <>
          {onDelete && (
            <button className="button ghost danger" type="button" onClick={handleDelete}>
              <Trash2 size={18} />
              删除
            </button>
          )}
          <button className="button primary" type="button" onClick={handleSave} disabled={!draft.content.trim()}>
            保存便签
          </button>
        </>
      }
    >
      <form className="form-grid" onSubmit={(event) => event.preventDefault()}>
        <label className="field full">
          <span>标题</span>
          <input value={draft.title} maxLength={50} onChange={(event) => update({ title: event.target.value })} placeholder="无标题便签" />
        </label>

        <div className="editor-toolbar full" role="toolbar" aria-label="便签格式">
          <button type="button" className="icon-button" onClick={() => appendMarkdown('bold')} aria-label="加粗">
            <Bold size={18} />
          </button>
          <button type="button" className="icon-button" onClick={() => appendMarkdown('italic')} aria-label="斜体">
            <Italic size={18} />
          </button>
          <button type="button" className="icon-button" onClick={() => appendMarkdown('list')} aria-label="列表">
            <List size={18} />
          </button>
          <button type="button" className="icon-button" onClick={() => appendMarkdown('link')} aria-label="链接">
            <Link size={18} />
          </button>
          <button type="button" className={`button ghost compact ${draft.pinned ? 'is-active' : ''}`} onClick={() => update({ pinned: !draft.pinned })}>
            <Pin size={16} />
            置顶
          </button>
        </div>

        <label className="field full">
          <span>内容</span>
          <textarea className="note-textarea" value={draft.content} rows={10} onChange={(event) => update({ content: event.target.value })} placeholder="记录灵感、清单或会议纪要" />
        </label>

        <label className="field full">
          <span>标签</span>
          <input value={tagText} onChange={(event) => setTagText(event.target.value)} placeholder="用逗号分隔，例如：工作，灵感" list="known-tags" />
          <datalist id="known-tags">
            {tags.map((tag) => (
              <option key={tag.id} value={tag.name} />
            ))}
          </datalist>
        </label>

        <label className="field full">
          <span>关联日程</span>
          <select value={draft.linkedEventId ?? ''} onChange={(event) => update({ linkedEventId: event.target.value || undefined })}>
            <option value="">不关联</option>
            {activeEvents.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </label>
      </form>
    </Modal>
  );
}
