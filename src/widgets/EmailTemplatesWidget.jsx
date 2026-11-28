import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Divider,
  Picker,
  PickerItem,
  Text,
  TextArea,
  TextField,
  ToggleButton
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import Delete from '@react-spectrum/s2/icons/Delete';
import Email from '@react-spectrum/s2/icons/Email';
import GlobeGrid from '@react-spectrum/s2/icons/GlobeGrid';
import ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import Send from '@react-spectrum/s2/icons/Send';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

const TEMPLATE_CATEGORIES = [
  { id: 'quotation', label: 'Quotation' },
  { id: 'follow-up', label: 'Follow-Up' },
  { id: 'payment-reminder', label: 'Payment Reminder' },
  { id: 'introduction', label: 'Introduction' },
  { id: 'custom', label: 'Custom' }
];

const CAT_LABEL = Object.fromEntries(TEMPLATE_CATEGORIES.map((c) => [c.id, c.label]));

const TEMPLATE_VARIABLES = [
  { key: 'client_name', label: 'Client Name', description: 'Recipient full or first name' },
  { key: 'client_email', label: 'Client Email', description: 'Selected client email address' },
  { key: 'company_name', label: 'Your Company', description: 'Studio / business brand name' },
  { key: 'sender_name', label: 'Sender Name', description: 'Your profile name' },
  { key: 'sender_email', label: 'Sender Email', description: 'Your business or personal email' },
  { key: 'amount', label: 'Amount', description: 'Quote / Invoice total figure' },
  { key: 'due_date', label: 'Due / Valid Date', description: 'Target deadline or validity' }
];

function applyMergeFields(text, vars) {
  return String(text || '').replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_, key) => vars[key] ?? `{{${key}}}`);
}

function detectVariableTrigger(text, cursorPos) {
  const pos = typeof cursorPos === 'number' ? cursorPos : text.length;
  const before = text.slice(0, pos);
  const match = before.match(/\{\{([a-z0-9_]*)$/i);
  if (!match) return null;
  return {
    start: before.length - match[0].length,
    end: pos,
    query: match[1].toLowerCase()
  };
}

function VariableMenu({ vars, query, activeIndex, onSelect }) {
  const matches = TEMPLATE_VARIABLES.filter(
    (v) =>
      !query ||
      v.key.includes(query) ||
      v.label.toLowerCase().includes(query)
  );
  if (matches.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label="Email template variables"
      className={style({
        borderRadius: 'lg',
        backgroundColor: 'layer-2',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-300',
        padding: 8,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        boxShadow: 'elevated',
        maxHeight: '[240px]',
        overflowY: 'auto',
        zIndex: 20
      })}
    >
      <div className={style({ paddingX: 8, paddingY: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' })}>
        <Text styles={style({ font: 'detail', color: 'neutral-subdued', fontWeight: 'bold' })}>
          Insert Variable ({matches.length})
        </Text>
        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>Click or press Enter</Text>
      </div>
      {matches.map((v, idx) => (
        <button
          key={v.key}
          type="button"
          role="option"
          aria-selected={idx === activeIndex}
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(v.key);
          }}
          style={{
            appearance: 'none',
            border: 'none',
            width: '100%',
            textAlign: 'left',
            padding: '8px 10px',
            borderRadius: 8,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            background: idx === activeIndex ? 'rgba(59, 99, 251, 0.16)' : 'transparent',
            color: 'inherit'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <span style={{ fontFamily: 'monospace', fontSize: 12.5, fontWeight: 700 }}>{`{{${v.key}}}`}</span>
            <span style={{ fontSize: 11.5, opacity: 0.72 }}>{v.description}</span>
          </div>
          <span style={{ fontSize: 11.5, opacity: 0.85, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {vars[v.key]}
          </span>
        </button>
      ))}
    </div>
  );
}

export function EmailTemplatesWidget({ state, onUpdateState, showToast }) {
  const templates = state.emailTemplates || [];
  const clients = state.clients || [];
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('none');
  const [amountVar, setAmountVar] = useState('$2,500');
  const [dueDateVar, setDueDateVar] = useState('Net 14 days');

  const [activeId, setActiveId] = useState(() => templates[0]?.id || 'new');
  const [name, setName] = useState(() => templates[0]?.name || '');
  const [category, setCategory] = useState(() => templates[0]?.category || 'follow-up');
  const [subject, setSubject] = useState(() => templates[0]?.subject || '');
  const [body, setBody] = useState(() => templates[0]?.body || '');

  // Variable {{ autocomplete state
  const [varPopup, setVarPopup] = useState(null); // { field: 'subject'|'body', start, end, query }
  const [varIndex, setVarIndex] = useState(0);
  const subjectWrapRef = useRef(null);
  const bodyWrapRef = useRef(null);

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const selectedClient = clients.find((c) => c.id === selectedClientId) || null;
  const mergeVars = useMemo(
    () => ({
      client_name: selectedClient?.name || 'there',
      client_email: selectedClient?.email || 'client@example.com',
      company_name: state.business?.companyName || state.profile?.name || 'Our Studio',
      sender_name: state.profile?.name || 'Alex',
      sender_email: state.business?.businessEmail || state.profile?.email || '',
      amount: amountVar || '$0',
      due_date: dueDateVar || 'Soon'
    }),
    [selectedClient, state.business, state.profile, amountVar, dueDateVar]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return `${t.name} ${t.subject} ${t.body}`.toLowerCase().includes(q);
    });
  }, [templates, categoryFilter, search]);

  const loadTemplateIntoComposer = (tpl) => {
    setActiveId(tpl.id);
    setName(tpl.name);
    setCategory(tpl.category || 'custom');
    setSubject(tpl.subject || '');
    setBody(tpl.body || '');
    setVarPopup(null);
  };

  const startBlankTemplate = () => {
    setActiveId('new');
    setName('');
    setCategory('follow-up');
    setSubject('');
    setBody('');
    setVarPopup(null);
  };

  // Sync if initial templates load after first mount
  useEffect(() => {
    if (activeId !== 'new' && !templates.some((t) => t.id === activeId)) {
      if (templates[0]) loadTemplateIntoComposer(templates[0]);
      else startBlankTemplate();
    }
  }, [templates, activeId]);

  const selectedTemplates = templates.filter((t) => selectedIds.includes(t.id));

  const getCaretPos = (field) => {
    const wrap = field === 'subject' ? subjectWrapRef.current : bodyWrapRef.current;
    const inputEl = wrap?.querySelector(field === 'subject' ? 'input' : 'textarea');
    return {
      el: inputEl,
      pos: typeof inputEl?.selectionStart === 'number' ? inputEl.selectionStart : null
    };
  };

  const handleFieldChange = (field, nextVal) => {
    if (field === 'subject') setSubject(nextVal);
    else setBody(nextVal);

    const { pos } = getCaretPos(field);
    const trig = detectVariableTrigger(nextVal, pos ?? nextVal.length);
    if (trig) {
      setVarPopup({ field, ...trig });
      setVarIndex(0);
    } else if (varPopup?.field === field) {
      setVarPopup(null);
    }
  };

  const insertVariableToken = (varKey, fieldOverride = null) => {
    const targetField = fieldOverride || varPopup?.field || 'body';
    const token = `{{${varKey}}}`;
    const current = targetField === 'subject' ? subject : body;
    const setter = targetField === 'subject' ? setSubject : setBody;

    let nextValue;
    let nextCursor;
    if (varPopup && varPopup.field === targetField) {
      nextValue = current.slice(0, varPopup.start) + token + current.slice(varPopup.end);
      nextCursor = varPopup.start + token.length;
    } else {
      const { pos } = getCaretPos(targetField);
      const insertAt = pos ?? current.length;
      nextValue = current.slice(0, insertAt) + token + current.slice(insertAt);
      nextCursor = insertAt + token.length;
    }

    setter(nextValue);
    setVarPopup(null);
    requestAnimationFrame(() => {
      const { el } = getCaretPos(targetField);
      if (el) {
        el.focus();
        el.setSelectionRange?.(nextCursor, nextCursor);
      }
    });
  };

  const handleComposerKeyDown = (field, e) => {
    if (!varPopup || varPopup.field !== field) return;
    const matches = TEMPLATE_VARIABLES.filter(
      (v) => !varPopup.query || v.key.includes(varPopup.query) || v.label.toLowerCase().includes(varPopup.query)
    );
    if (matches.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setVarIndex((i) => (i + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setVarIndex((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      insertVariableToken(matches[Math.min(varIndex, matches.length - 1)].key, field);
    } else if (e.key === 'Escape') {
      setVarPopup(null);
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim()) {
      return showToast('Enter template name and email subject.', 'negative');
    }
    let savedId = activeId;
    await onUpdateState((draft) => {
      draft.emailTemplates = draft.emailTemplates || [];
      if (activeId !== 'new') {
        const target = draft.emailTemplates.find((t) => t.id === activeId);
        if (target) {
          target.name = name.trim();
          target.category = category;
          target.subject = subject.trim();
          target.body = body;
          target.updatedAt = Date.now();
          return;
        }
      }
      const created = {
        id: makeId('tpl'),
        name: name.trim(),
        category,
        subject: subject.trim(),
        body,
        updatedAt: Date.now()
      };
      draft.emailTemplates.unshift(created);
      savedId = created.id;
    });
    setActiveId(savedId);
    showToast(activeId === 'new' ? 'Email template created!' : 'Email template updated!', 'positive');
  };

  const resolvedSubject = applyMergeFields(subject, mergeVars);
  const resolvedBody = applyMergeFields(body, mergeVars);
  const toAddress = selectedClient?.email || '';

  const openDefaultMailApp = () => {
    const crlfBody = resolvedBody.replace(/\r?\n/g, '\r\n').slice(0, 1500);
    const mailtoHref = `mailto:${encodeURIComponent(toAddress)}?subject=${encodeURIComponent(resolvedSubject)}&body=${encodeURIComponent(crlfBody)}`;
    const link = document.createElement('a');
    link.href = mailtoHref;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Launched mail client. If no desktop app is configured, try Open in Gmail or Copy Email.', 'info');
  };

  const openInGmail = () => {
    const params = new URLSearchParams({
      view: 'cm',
      fs: '1',
      to: toAddress,
      su: resolvedSubject,
      body: resolvedBody.slice(0, 1800)
    });
    window.open(`https://mail.google.com/mail/?${params.toString()}`, '_blank', 'noopener');
  };

  return (
    <article
      aria-label="Email templates"
      className={style({
        gridColumnEnd: 'span 12',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: { default: 16, sm: 20 },
        minHeight: '[580px]',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      })}
    >
      {/* Header */}
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <Email />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Email Templates</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {templates.length} saved
          </Badge>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <ToggleButton
            size="S"
            isSelected={selectMode}
            onChange={(val) => {
              setSelectMode(val);
              if (!val) setSelectedIds([]);
            }}
          >
            <ListMultiSelect />
            <Text>Select</Text>
          </ToggleButton>
          <Button variant="accent" size="S" onPress={startBlankTemplate}>
            <Add />
            <Text>New Template</Text>
          </Button>
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={filtered.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(filtered.map((t) => t.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'email-templates-export.csv',
              [
                { header: 'Name', accessor: 'name' },
                { header: 'Category', accessor: 'category' },
                { header: 'Subject', accessor: 'subject' },
                { header: 'Body', accessor: 'body' }
              ],
              selectedTemplates
            );
            showToast(`Exported ${selectedTemplates.length} templates as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('email-templates-export.json', selectedTemplates);
            showToast(`Exported ${selectedTemplates.length} templates as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.emailTemplates = (draft.emailTemplates || []).filter((t) => !selectedIds.includes(t.id));
            });
            showToast(`Deleted ${selectedIds.length} templates.`);
            setSelectedIds([]);
          }}
        />
      )}

      {/* Two-Pane Studio: Left Template Library | Right Composer + Live Inbox Preview */}
      <div
        className={style({
          display: 'grid',
          gridTemplateColumns: { default: '1fr', lg: '[340px minmax(0, 1fr)]' },
          gap: 16,
          alignItems: 'start',
          flexGrow: 1
        })}
      >
        {/* Left Library */}
        <div
          className={style({
            padding: 12,
            borderRadius: 'lg',
            backgroundColor: 'layer-1',
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: 'gray-200',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          })}
        >
          <div className={style({ display: 'grid', gridTemplateColumns: '[minmax(0, 1fr) 136px]', gap: 8 })}>
            <TextField
              aria-label="Search email templates"
              placeholder="Search templates..."
              value={search}
              onChange={setSearch}
            />
            <Picker
              aria-label="Filter email templates"
              selectedKey={categoryFilter}
              onSelectionChange={(k) => setCategoryFilter(String(k))}
            >
              <PickerItem id="all">All ({templates.length})</PickerItem>
              {TEMPLATE_CATEGORIES.map((c) => (
                <PickerItem key={c.id} id={c.id}>
                  {c.label}
                </PickerItem>
              ))}
            </Picker>
          </div>

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '[520px]', overflowY: 'auto' })}>
            {filtered.length === 0 ? (
              <div className={style({ padding: 16, textAlign: 'center' })}>
                <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                  No templates match your filter.
                </Text>
              </div>
            ) : (
              filtered.map((tpl) => {
                const isSelected = activeId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => loadTemplateIntoComposer(tpl)}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      cursor: 'pointer',
                      border: isSelected ? '1.5px solid #3b63fb' : '1px solid rgba(128,128,128,0.22)',
                      background: isSelected ? 'rgba(59, 99, 251, 0.10)' : 'transparent',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4
                    }}
                  >
                    <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                        {selectMode && (
                          <div onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              aria-label={`Select ${tpl.name}`}
                              isSelected={selectedIds.includes(tpl.id)}
                              onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, tpl.id))}
                            />
                          </div>
                        )}
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{tpl.name}</Text>
                      </div>
                      <ActionButton
                        isQuiet
                        size="S"
                        aria-label={`Delete ${tpl.name}`}
                        onPress={() =>
                          requestDelete({
                            title: `Delete "${tpl.name}"?`,
                            message: 'This email template will be permanently removed.',
                            confirmLabel: 'Delete Template',
                            onConfirm: async () => {
                              await onUpdateState((draft) => {
                                draft.emailTemplates = (draft.emailTemplates || []).filter((x) => x.id !== tpl.id);
                              });
                              showToast('Template deleted.');
                            }
                          })
                        }
                      >
                        <Delete />
                      </ActionButton>
                    </div>
                    <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                      <span style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                        <Badge variant={isSelected ? 'accent' : 'neutral'} fillStyle="subtle" size="S">
                          {CAT_LABEL[tpl.category] || tpl.category}
                        </Badge>
                      </span>
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
                        {tpl.subject}
                      </Text>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Composer & Live Email Envelope Preview */}
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 })}>
          {/* Live Variable Context Strip */}
          <div
            className={style({
              padding: 12,
              borderRadius: 'lg',
              backgroundColor: 'layer-1',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'gray-200',
              display: 'grid',
              gridTemplateColumns: '[repeat(auto-fit, minmax(min(100%, 160px), 1fr))]',
              gap: 8,
              alignItems: 'end'
            })}
          >
            <Picker
              label="Recipient Client"
              selectedKey={selectedClientId}
              onSelectionChange={(k) => setSelectedClientId(String(k))}
            >
              <PickerItem id="none">Generic (&quot;there&quot;)</PickerItem>
              {clients.map((c) => (
                <PickerItem key={c.id} id={c.id}>
                  {c.name}
                </PickerItem>
              ))}
            </Picker>
            <TextField label="{{amount}}" value={amountVar} onChange={setAmountVar} />
            <TextField label="{{due_date}}" value={dueDateVar} onChange={setDueDateVar} />
          </div>

          <div
            className={style({
              display: 'grid',
              gridTemplateColumns: { default: '1fr', xl: '[minmax(0, 1fr) minmax(0, 0.95fr)]' },
              gap: 16,
              alignItems: 'start'
            })}
          >
            {/* Composer Form */}
            <form
              onSubmit={handleSaveTemplate}
              className={style({
                padding: 16,
                borderRadius: 'lg',
                backgroundColor: 'layer-1',
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: 'gray-200',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              })}
            >
              <div className={style({ display: 'grid', gridTemplateColumns: '[repeat(auto-fit, minmax(min(100%, 160px), 1fr))]', gap: 8 })}>
                <TextField label="Template Name" placeholder="Q4 Proposal Follow-Up" value={name} onChange={setName} />
                <Picker label="Category" selectedKey={category} onSelectionChange={(k) => setCategory(String(k))}>
                  {TEMPLATE_CATEGORIES.map((c) => (
                    <PickerItem key={c.id} id={c.id}>
                      {c.label}
                    </PickerItem>
                  ))}
                </Picker>
              </div>

              <div ref={subjectWrapRef} className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
                <TextField
                  label="Subject Line (Type {{ for variables)"
                  placeholder="Following up on {{company_name}} proposal"
                  value={subject}
                  onChange={(v) => handleFieldChange('subject', v)}
                  onKeyDown={(e) => handleComposerKeyDown('subject', e)}
                />
                {varPopup?.field === 'subject' && (
                  <VariableMenu
                    vars={mergeVars}
                    query={varPopup.query}
                    activeIndex={varIndex}
                    onSelect={(key) => insertVariableToken(key, 'subject')}
                  />
                )}
              </div>

              <div ref={bodyWrapRef} className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
                <TextArea
                  label="Email Body (Type {{ to list & insert all variables)"
                  placeholder="Hi {{client_name}},..."
                  value={body}
                  onChange={(v) => handleFieldChange('body', v)}
                  onKeyDown={(e) => handleComposerKeyDown('body', e)}
                  styles={style({ minHeight: '[180px]' })}
                />
                {varPopup?.field === 'body' && (
                  <VariableMenu
                    vars={mergeVars}
                    query={varPopup.query}
                    activeIndex={varIndex}
                    onSelect={(key) => insertVariableToken(key, 'body')}
                  />
                )}
              </div>

              {/* Quick Insert Variable Chips */}
              <div className={style({ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' })}>
                <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>Variables:</Text>
                {TEMPLATE_VARIABLES.map((v) => (
                  <ActionButton
                    key={v.key}
                    size="S"
                    onPress={() => insertVariableToken(v.key, 'body')}
                  >
                    <Text>{`{{${v.key}}}`}</Text>
                  </ActionButton>
                ))}
              </div>

              <div className={style({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                {activeId !== 'new' && (
                  <Button
                    variant="secondary"
                    fillStyle="outline"
                    size="S"
                    onPress={startBlankTemplate}
                  >
                    New Blank
                  </Button>
                )}
                <Button type="submit" variant="accent" size="S">
                  <Add />
                  <Text>{activeId === 'new' ? 'Create Template' : 'Save Template'}</Text>
                </Button>
              </div>
            </form>

            {/* Live Rendered Light-Surface Email Envelope Preview */}
            <div
              className={style({
                borderRadius: 'lg',
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: 'gray-200',
                backgroundColor: 'layer-1',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              })}
            >
              <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Live Email Preview</Text>
                <Badge variant="positive" fillStyle="subtle" size="S">Ready to Send</Badge>
              </div>

              <div
                style={{
                  background: '#ffffff',
                  color: '#0f172a',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  minHeight: 240
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5, color: '#475569' }}>
                  <div>
                    <strong>To:</strong> {toAddress || `${mergeVars.client_name} <select client above>`}
                  </div>
                  <div style={{ color: '#0f172a', fontSize: 14.5, fontWeight: 700, marginTop: 2 }}>
                    {resolvedSubject || 'Email subject preview...'}
                  </div>
                </div>
                <div style={{ height: 1, background: '#e2e8f0' }} />
                <div style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: 'pre-line', color: '#1e293b' }}>
                  {resolvedBody || 'Start typing your email body or type {{ to pick a variable...'}
                </div>
              </div>

              <Divider size="S" />

              <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                <Button
                  variant="accent"
                  size="S"
                  onPress={() => {
                    navigator.clipboard?.writeText(`Subject: ${resolvedSubject}\n\n${resolvedBody}`);
                    showToast('Subject & body copied to clipboard!', 'positive');
                  }}
                >
                  <Copy />
                  <Text>Copy Email</Text>
                </Button>
                <Button variant="secondary" size="S" onPress={openDefaultMailApp}>
                  <Send />
                  <Text>Open Mail App</Text>
                </Button>
                <Button variant="secondary" fillStyle="outline" size="S" onPress={openInGmail}>
                  <GlobeGrid />
                  <Text>Open in Gmail</Text>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {confirmDialog}
    </article>
  );
}
