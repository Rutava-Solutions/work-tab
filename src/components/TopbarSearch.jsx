import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, SearchField, Text } from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Link as LinkIcon
} from '../ui/icons.jsx';

export function TopbarSearch({ state, showToast }) {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const localHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits = [];

    for (const link of state.business?.links || []) {
      if (`${link.label} ${link.url} ${link.category}`.toLowerCase().includes(q)) {
        hits.push({
          id: link.id,
          type: 'Link',
          title: link.label,
          sub: link.url,
          action: () => {
            navigator.clipboard?.writeText(link.url);
            showToast(`Copied ${link.label}`, 'positive');
          }
        });
      }
    }

    for (const note of state.notes || []) {
      if (`${note.title} ${note.body}`.toLowerCase().includes(q)) {
        hits.push({
          id: note.id,
          type: 'Note',
          title: note.title || 'Untitled note',
          sub: (note.body || '').slice(0, 60),
          action: () => {
            navigator.clipboard?.writeText(note.body || note.title);
            showToast('Copied note text!', 'positive');
          }
        });
      }
    }

    for (const prm of state.prompts || []) {
      if (`${prm.title} ${prm.category} ${(prm.tags || []).join(' ')} ${prm.body}`.toLowerCase().includes(q)) {
        hits.push({
          id: prm.id,
          type: 'Prompt',
          title: prm.title,
          sub: `${prm.category || 'General'} · Click to copy`,
          action: () => {
            navigator.clipboard?.writeText(prm.body || prm.title);
            showToast(`Copied prompt "${prm.title}"!`, 'positive');
          }
        });
      }
    }

    for (const todo of state.todos || []) {
      if (todo.text.toLowerCase().includes(q)) {
        hits.push({
          id: todo.id,
          type: 'To-Do',
          title: todo.text,
          sub: todo.done ? 'Completed' : 'Active task',
          action: () => showToast(`Task: ${todo.text}`)
        });
      }
    }

    for (const lead of state.leads || []) {
      if (`${lead.name} ${lead.contact} ${lead.serviceName}`.toLowerCase().includes(q)) {
        hits.push({
          id: lead.id,
          type: 'Lead',
          title: lead.name,
          sub: [lead.serviceName, lead.contact || lead.status].filter(Boolean).join(' · '),
          action: () => {
            if (lead.contact) {
              navigator.clipboard?.writeText(lead.contact);
              showToast(`Copied ${lead.name} contact!`, 'positive');
            } else {
              showToast(`Lead: ${lead.name} (${lead.status})`);
            }
          }
        });
      }
    }

    for (const doc of [...(state.invoices || []), ...(state.quotes || [])]) {
      if (`${doc.number} ${doc.clientName} ${doc.clientEmail}`.toLowerCase().includes(q)) {
        hits.push({
          id: doc.id,
          type: doc.docType === 'quote' ? 'Quote' : 'Invoice',
          title: doc.number,
          sub: `${doc.clientName || 'Unnamed Client'} · ${doc.status || 'draft'}`,
          action: () => showToast(`${doc.number}: ${doc.clientName || 'Client'}`)
        });
      }
    }

    return hits.slice(0, 8);
  }, [query, state.business, state.notes, state.prompts, state.todos, state.leads, state.invoices, state.quotes, showToast]);

  const runSearch = async (rawQuery) => {
    const q = (rawQuery ?? query).trim();
    if (!q) return;

    if (/^https?:\/\//i.test(q)) {
      window.location.href = q;
      return;
    }

    const engine = state.settings?.searchEngine || 'chrome-default';
    if (engine === 'chrome-default' && typeof chrome !== 'undefined' && chrome.search?.query) {
      try {
        await chrome.search.query({ text: q, disposition: 'CURRENT_TAB' });
        return;
      } catch {
        // Fallback below
      }
    }

    const encoded = encodeURIComponent(q);
    window.location.href =
      engine === 'duckduckgo'
        ? `https://duckduckgo.com/?q=${encoded}`
        : `https://www.google.com/search?q=${encoded}`;
  };

  const showDropdown = dropdownOpen && query.trim() && localHits.length > 0;

  return (
    <div
      ref={containerRef}
      className={`topbar-search-wrap ${style({
        position: 'relative',
        flexGrow: 1,
        flexShrink: 1,
        minWidth: { default: 0, md: 240 },
        maxWidth: '[640px]',
        display: 'flex',
        alignItems: 'center'
      })}`}
    >
      <SearchField
        ref={inputRef}
        size="M"
        aria-label="Smart search across web, business links, notes, and tasks"
        placeholder="Smart search — web, links, notes, tasks (Press /)"
        value={query}
        onChange={(val) => {
          setQuery(val);
          setDropdownOpen(true);
        }}
        onFocus={() => setDropdownOpen(true)}
        onSubmit={(val) => runSearch(val)}
        styles={style({ width: 'full' })}
      />

      {showDropdown && (
        <div
          className={`wt-surface-elevated ${style({
            position: 'absolute',
            top: '[calc(100% + 8px)]',
            insetX: 0,
            zIndex: 50,
            backgroundColor: 'elevated',
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: 'gray-300',
            borderRadius: 'lg',
            boxShadow: 'elevated',
            maxHeight: '[260px]',
            overflowY: 'auto',
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 4
          })}`}
        >
          {localHits.map((hit) => (
            <ActionButton
              key={`${hit.type}_${hit.id}`}
              isQuiet
              styles={style({ width: 'full', justifyContent: 'start' })}
              onPress={() => {
                hit.action();
                setDropdownOpen(false);
              }}
            >
              <LinkIcon />
              <Text>{`${hit.title} (${hit.type}) — ${hit.sub}`}</Text>
            </ActionButton>
          ))}
        </div>
      )}
    </div>
  );
}
