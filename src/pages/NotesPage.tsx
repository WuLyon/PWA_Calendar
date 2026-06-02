import { Pin, Plus, Search, Tag as TagIcon, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { NoteEditor } from '../components/notes/NoteEditor';
import { createBlankNote, useAppStore } from '../stores/appStore';
import type { EventColor, Note, Tag } from '../types/domain';
import { createId } from '../utils/id';

const tagColors: EventColor[] = ['blue', 'green', 'purple', 'orange', 'red', 'gray'];

export function NotesPage() {
  const notes = useAppStore((state) => state.notes);
  const tags = useAppStore((state) => state.tags);
  const events = useAppStore((state) => state.events);
  const upsertNote = useAppStore((state) => state.upsertNote);
  const removeNote = useAppStore((state) => state.removeNote);
  const toggleNotePin = useAppStore((state) => state.toggleNotePin);
  const upsertTag = useAppStore((state) => state.upsertTag);
  const removeTag = useAppStore((state) => state.removeTag);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [newTag, setNewTag] = useState('');

  const filteredNotes = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return notes
      .filter((note) => !note.archived)
      .filter((note) => (tagFilter ? note.tags.includes(tagFilter) : true))
      .filter((note) => {
        if (!normalized) return true;
        return `${note.title} ${note.content} ${note.tags.join(' ')}`.toLowerCase().includes(normalized);
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, query, tagFilter]);

  async function handleSave(note: Note) {
    const action = notes.some((item) => item.id === note.id) ? 'update' : 'create';
    await upsertNote(note, action);
    await ensureTags(note.tags, tags, upsertTag);
  }

  async function createTag() {
    const name = newTag.trim();
    if (!name || tags.some((tag) => tag.name === name)) return;
    const now = Date.now();
    await upsertTag(
      {
        id: createId('tag'),
        name,
        color: tagColors[tags.length % tagColors.length],
        createdAt: now,
        updatedAt: now
      },
      'create'
    );
    setNewTag('');
  }

  return (
    <section className="page notes-page" aria-labelledby="notes-title">
      <div className="page-toolbar">
        <div>
          <p className="eyebrow">Notes</p>
          <h1 id="notes-title">备忘录</h1>
        </div>
        <button className="button primary compact" type="button" onClick={() => setEditingNote(createBlankNote())}>
          <Plus size={18} />
          便签
        </button>
      </div>

      <div className="notes-tools">
        <label className="search-field">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索便签内容或标签" />
        </label>
        <div className="chip-row" aria-label="标签筛选">
          <button className={`choice-chip ${tagFilter === '' ? 'is-active' : ''}`} type="button" onClick={() => setTagFilter('')}>
            全部
          </button>
          {tags.map((tag) => (
            <button key={tag.id} className={`choice-chip color-${tag.color} ${tagFilter === tag.name ? 'is-active' : ''}`} type="button" onClick={() => setTagFilter(tag.name)}>
              {tag.name}
            </button>
          ))}
        </div>
      </div>

      <section className="tag-manager" aria-label="标签管理">
        <TagIcon size={18} />
        <input value={newTag} onChange={(event) => setNewTag(event.target.value)} placeholder="新标签" onKeyDown={(event) => event.key === 'Enter' && void createTag()} />
        <button className="button ghost compact" type="button" onClick={createTag}>
          添加标签
        </button>
      </section>

      {filteredNotes.length === 0 ? (
        <div className="empty-state">还没有匹配的便签。</div>
      ) : (
        <div className="note-list">
          {filteredNotes.map((note) => (
            <article className={`note-card ${note.pinned ? 'is-pinned' : ''}`} key={note.id}>
              <button className="note-main" type="button" onClick={() => setEditingNote(note)}>
                <span className="note-title-row">
                  <strong>{note.title || '无标题便签'}</strong>
                  {note.pinned && <Pin size={16} aria-label="已置顶" />}
                </span>
                <span className="note-content">{note.content}</span>
                <span className="tag-list">
                  {note.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      {tag}
                    </span>
                  ))}
                </span>
              </button>
              <div className="note-actions">
                <button className="icon-button" type="button" onClick={() => void toggleNotePin(note.id)} aria-label={note.pinned ? '取消置顶' : '置顶'}>
                  <Pin size={17} />
                </button>
                <button className="icon-button danger" type="button" onClick={() => void removeNote(note.id)} aria-label="删除便签">
                  <Trash2 size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tags.length > 0 && (
        <section className="tag-cleanup" aria-label="删除标签">
          {tags.map((tag) => (
            <button className="tag-chip removable" key={tag.id} type="button" onClick={() => void removeTag(tag.id)}>
              {tag.name} ×
            </button>
          ))}
        </section>
      )}

      <NoteEditor note={editingNote} tags={tags} events={events} open={Boolean(editingNote)} onClose={() => setEditingNote(null)} onSave={handleSave} onDelete={editingNote && notes.some((note) => note.id === editingNote.id) ? removeNote : undefined} />
    </section>
  );
}

async function ensureTags(tagNames: string[], existingTags: Tag[], upsertTag: (tag: Tag, action?: 'create' | 'update') => Promise<void>) {
  const known = new Set(existingTags.map((tag) => tag.name));
  const missing = tagNames.filter((tag) => !known.has(tag));

  for (const [index, name] of missing.entries()) {
    const now = Date.now();
    await upsertTag(
      {
        id: createId('tag'),
        name,
        color: tagColors[(existingTags.length + index) % tagColors.length],
        createdAt: now,
        updatedAt: now
      },
      'create'
    );
  }
}
