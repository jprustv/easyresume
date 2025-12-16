import React, { useState, useEffect, useRef } from 'react';

interface BulletInputProps {
  value?: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  examples?: string[];
  // Called when a suggestion is clicked. Parent can use this to mark the
  // suggestion as being used globally so it won't be shown for other
  // experiences.
  onSuggestionClick?: (text: string) => void;
  // When true, pasted text will be inserted as a single bullet (no splitting by lines)
  pasteAsSingle?: boolean;
}

type Item = { id: string; text: string };

const SortableItem: React.FC<{ index: number; item: Item; onDelete: () => void; onEdit: (v: string) => void; onDragStart: (i: number) => void; onDropOn: (i: number) => void }> = ({ index, item, onDelete, onEdit, onDragStart, onDropOn }) => {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text);
  useEffect(() => setText(item.text), [item.text]);
  return (
    <div draggable onDragStart={() => onDragStart(index)} onDragOver={(e) => e.preventDefault()} onDrop={() => onDropOn(index)} className="flex items-center gap-2 bg-gray-50 rounded-md px-3 py-1 border">
      <div className="cursor-grab text-gray-400">☰</div>
      {editing ? (
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onBlur={() => { setEditing(false); onEdit(text); }} className="border-none outline-none bg-transparent" />
      ) : (
        <div onClick={() => setEditing(true)} className="text-sm">{item.text}</div>
      )}
      <button onClick={onDelete} className="text-gray-400 ml-2">✕</button>
    </div>
  );
};

const BulletInput: React.FC<BulletInputProps> = ({ value = [], onChange, placeholder, examples = [], onSuggestionClick, pasteAsSingle = false }) => {
  const [items, setItems] = useState<Item[]>(() => value.map((v, i) => ({ id: `${Date.now()}-${i}`, text: v })));
  // Local visible suggestions so we can remove a suggestion once the user
  // clicks it without mutating the `examples` prop provided by the parent.
  const [visibleExamples, setVisibleExamples] = useState<string[]>(() => examples || []);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastExamplesRef = useRef<string | null>(null);

  useEffect(() => {
    // Avoid updating state if the textual content hasn't actually changed.
    // The parent often passes freshly allocated arrays (same contents, different
    // identity) which would otherwise trigger repeated updates and can lead
    // to render loops. We compare content and only update when necessary.
    const nextTexts = (value || []).map((v) => String(v || ''));
    setItems((prev) => {
      const prevTexts = prev.map((p) => p.text);
      if (prevTexts.length === nextTexts.length && prevTexts.every((t, i) => t === nextTexts[i])) return prev;
      return nextTexts.map((t, i) => ({ id: `${Date.now()}-${i}`, text: t }));
    });

    // Only replace the visible examples when the source `examples` prop
    // actually changes. This prevents re-introducing suggestions the user
    // has already dismissed or that were consumed by the system.
    const nextEx = examples || [];
    const serialized = JSON.stringify(nextEx);
    setVisibleExamples((prevVis) => {
      // If we've already seen this exact examples array (by content), don't
      // overwrite any local removals the user made; just keep the local
      // visible list.
      if (lastExamplesRef.current === serialized) return prevVis;
      // Otherwise, remember this examples content and replace.
      lastExamplesRef.current = serialized;
      if (prevVis.length === nextEx.length && prevVis.every((s, i) => s === nextEx[i])) return prevVis;
      return nextEx;
    });
  }, [value, examples]);

  // If the parent or a system action adds a bullet that matches a suggestion,
  // remove that suggestion from the visible list so it doesn't linger.
  useEffect(() => {
    if (!visibleExamples || visibleExamples.length === 0) return;
    const itemTexts = items.map(i => i.text);
    const filtered = visibleExamples.filter(ex => !itemTexts.includes(ex));
    // Only update when the filtered list actually changed to avoid no-op state sets
    if (filtered.length !== visibleExamples.length || filtered.some((v, i) => v !== visibleExamples[i])) {
      setVisibleExamples(filtered);
    }
  }, [items]);

  const commitChange = (next: Item[]) => {
    setItems(next);
    onChange(next.map(i => i.text));
  };

  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = items.slice();
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commitChange(next);
    (async () => {
      try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.bullet_reordered', { from, to }); } catch (e) {}
    })();
  };

  const handleAdd = (text: string) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    const exists = items.some(it => it.text === trimmed);
    if (exists) return;
    const next = [{ id: `${Date.now()}-add`, text: trimmed }, ...items];
    commitChange(next);
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.focus();
    }
    (async () => { try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.bullet_added', { length: trimmed.length }); } catch (e) {} })();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd(inputRef.current?.value || '');
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (!text) return;
    e.preventDefault();
    if (pasteAsSingle) {
      const trimmed = String(text || '').trim();
      if (!trimmed) return;
      // Add the entire pasted text as a single bullet if it doesn't already exist
      if (items.some(it => it.text === trimmed)) return;
      const toAdd = [{ id: `${Date.now()}-paste-single`, text: trimmed }];
      const next = [...toAdd, ...items];
      commitChange(next);
      (async () => { try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.bullets_pasted', { count: 1, mode: 'single' }); } catch (e) {} })();
      return;
    }

    const parts = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (parts.length === 0) return;
    // Prepend pasted lines in order (first line becomes first item)
    const toAdd = parts.filter(p => !items.some(it => it.text === p)).map((p, i) => ({ id: `${Date.now()}-paste-${i}`, text: p }));
    if (toAdd.length === 0) return;
    // Preserve the order of pasted lines: first pasted line becomes the first bullet
    const next = [...toAdd, ...items];
    commitChange(next);
    (async () => { try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.bullets_pasted', { count: toAdd.length }); } catch (e) {} })();
  };

  return (
    <div className="space-y-2">
      {/* Input at the top so user always sees it even when many suggestions exist */}
      <div className="mt-2 flex gap-2">
        <input ref={inputRef} onKeyDown={handleKeyDown} onPaste={handlePaste} placeholder={placeholder} className="flex-1 rounded border p-2" />
        <button onClick={() => { handleAdd(inputRef.current?.value || ''); }} className="px-3 py-2 bg-gray-100 rounded">Add</button>
      </div>

      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <SortableItem
            key={it.id}
            index={i}
            item={it}
            onDelete={() => { const next = items.filter((_, idx) => idx !== i); commitChange(next); (async () => { try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.bullet_deleted', { index: i }); } catch (e) {} })(); }}
            onEdit={(v) => { const next = items.slice(); next[i] = { ...next[i], text: v }; commitChange(next); (async () => { try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.bullet_edited', { index: i, length: String(v || '').length }); } catch (e) {} })(); }}
            onDragStart={(idx) => setDragIndex(idx)}
            onDropOn={(idx) => { if (dragIndex != null) move(dragIndex, idx); setDragIndex(null); }}
          />
        ))}
        {visibleExamples && visibleExamples.length > 0 && visibleExamples.map((ex, i) => (
          <div
            key={`ex-${i}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                // Always remove the clicked suggestion from the visible list
                // (even if the item already exists) so it doesn't linger.
                setVisibleExamples(prev => prev.filter(x => x !== ex));
                const exists = items.some(it => it.text === ex);
                if (!exists) {
                  const next = [{ id: `${Date.now()}-ex-${i}`, text: ex }, ...items];
                  commitChange(next);
                }
                // Notify parent that a suggestion was used
                if (typeof onSuggestionClick === 'function') onSuggestionClick(ex);
                (async () => { try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.suggestion_clicked', { index: i }); } catch (e) {} })();
              }
            }}
            onClick={() => {
              // Remove the suggestion so it doesn't remain visible after a
              // click even if the corresponding bullet already exists.
              setVisibleExamples(prev => prev.filter(x => x !== ex));
              const exists = items.some(it => it.text === ex);
              if (exists) return;
              const next = [{ id: `${Date.now()}-ex-${i}`, text: ex }, ...items];
              commitChange(next);
              // Notify parent that a suggestion was used
              if (typeof onSuggestionClick === 'function') onSuggestionClick(ex);
              (async () => { try { const analytics = await import('../../lib/analytics'); analytics.default.trackEvent('profile_editor.suggestion_clicked', { index: i }); } catch (e) {} })();
            }}
            className="flex items-center gap-2 bg-gray-100 text-gray-500 rounded-md px-3 py-1 border cursor-pointer"
          >
            {ex}
          </div>
        ))}
      </div>
      
    </div>
  );
};

export default BulletInput;
