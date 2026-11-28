import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  Button,
  SearchField,
  SegmentedControl,
  SegmentedControlItem,
  Text
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import Search from '@react-spectrum/s2/icons/Search';

export function SearchWidget({ state, onOpenBizVault, showToast }) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('all');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const pinnedLinks = (state.business?.links || []).filter((l) => l.pinned).slice(0, 6);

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
    if (!q || mode === 'web') return [];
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

    return hits.slice(0, 8);
  }, [query, mode, state.business, state.notes, state.todos, showToast]);

  const runSearch = async (rawQuery) => {
    const q = (rawQuery ?? query).trim();
    if (!q) return;

    if (mode === 'local') {
      setDropdownOpen(true);
      return;
    }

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

  const showDropdown = dropdownOpen && query.trim() && mode !== 'web' && (localHits.length > 0 || mode === 'local');

  return (
    <article
      ref={containerRef}
      aria-label="Search and quick links"
      className={style({
        gridColumnEnd: { default: 'span 12', md: 'span 7', lg: 'span 6' },
        position: 'relative',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 16
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <Search />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Quick Search</Text>
        </div>

        <SegmentedControl
          aria-label="Search scope"
          selectedKey={mode}
          onSelectionChange={(k) => setMode(String(k))}
        >
          <SegmentedControlItem id="all">Smart</SegmentedControlItem>
          <SegmentedControlItem id="web">Web</SegmentedControlItem>
          <SegmentedControlItem id="local">Vault &amp; Notes</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div className={style({ display: 'flex', gap: 8, alignItems: 'center' })}>
        <SearchField
          ref={inputRef}
          size="L"
          aria-label="Search web, business links, notes, or tasks"
          placeholder="Search web, business links, notes, or tasks... (Press /)"
          value={query}
          onChange={(val) => {
            setQuery(val);
            setDropdownOpen(true);
          }}
          onFocus={() => setDropdownOpen(true)}
          onSubmit={(val) => runSearch(val)}
          styles={style({ flexGrow: 1 })}
        />
        <Button variant="accent" size="L" onPress={() => runSearch()}>
          Search
        </Button>
      </div>

      {showDropdown && (
        <div
          className={style({
            position: 'absolute',
            top: '[calc(100% - 8px)]',
            insetX: 20,
            zIndex: 30,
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
          })}
        >
          {localHits.length === 0 ? (
            <div className={style({ padding: 12, textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>No matching links, notes, or tasks.</Text>
            </div>
          ) : (
            localHits.map((hit) => (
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
            ))
          )}
        </div>
      )}

      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
        {pinnedLinks.length > 0 ? (
          pinnedLinks.map((l) => (
            <ActionButton
              key={l.id}
              size="S"
              aria-label={`Copy ${l.label} link`}
              onPress={() => {
                navigator.clipboard?.writeText(l.url);
                showToast('Link copied to clipboard!', 'positive');
              }}
            >
              <LinkIcon />
              <Text>{l.label}</Text>
            </ActionButton>
          ))
        ) : (
          <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>
            Pin links in Business Links for 1-click copy shortcuts here.
          </Text>
        )}
        <ActionButton size="S" onPress={onOpenBizVault}>
          <Add />
          <Text>Manage Links</Text>
        </ActionButton>
      </div>
    </article>
  );
}
