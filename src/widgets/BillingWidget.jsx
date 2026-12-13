import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Divider,
  Picker,
  PickerItem,
  ProgressBar,
  SegmentedControl,
  SegmentedControlItem,
  Tab,
  TabList,
  Tabs,
  Text,
  TextArea,
  TextField,
  ToggleButton
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Add,
  ChevronLeft,
  Delete,
  Download,
  Duplicate,
  Edit,
  File as FileIcon,
  FileConvert,
  ListMultiSelect,
  Print
} from '../ui/icons.jsx';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import {
  DOC_TEMPLATES,
  INVOICE_STATUSES,
  PAPER_SIZES,
  QUOTE_STATUSES,
  buildDocumentHtml,
  calculateDocTotals,
  exportDocumentHtml,
  exportDocumentPdf,
  getPaperSizeSpec,
  nextDocumentNumber,
  todayIsoDate
} from '../utils/billing.js';
import { formatMoney, parseMoneyValue } from '../utils/currency.js';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

function createBlankDoc(existingDocs, docType) {
  return {
    id: makeId(docType === 'quote' ? 'quo' : 'inv'),
    docType,
    number: nextDocumentNumber(existingDocs, docType),
    status: 'draft',
    template: 'modern',
    paperSize: 'a4',
    issueDate: todayIsoDate(0),
    dueDate: todayIsoDate(docType === 'quote' ? 30 : 14),
    clientId: '',
    clientName: '',
    clientCompany: '',
    clientEmail: '',
    clientAddress: '',
    items: [{ id: makeId('itm'), description: '', qty: 1, rate: '' }],
    taxRate: '0',
    discount: '0',
    payments: [],
    notes: docType === 'quote' ? 'Valid for 30 days. 50% deposit upon acceptance.' : 'Thank you for your business. Payment due within 14 days.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function LineItemServiceCombobox({
  item,
  index,
  services,
  currency,
  onChangeDescription,
  onSelectService,
  onCreateService
}) {
  const [open, setOpen] = useState(false);
  const [newType, setNewType] = useState('service');
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [open]);

  const trimmed = String(item.description || '').trim();
  const q = trimmed.toLowerCase();
  const filteredServices = q
    ? services.filter((s) => String(s.name || '').toLowerCase().includes(q))
    : services;
  const hasExactMatch = Boolean(q) && services.some((s) => String(s.name || '').trim().toLowerCase() === q);

  return (
    <div ref={wrapRef} style={{ position: 'relative', minWidth: 0 }}>
      <div onClick={() => setOpen(true)}>
        <TextField
          aria-label={`Item ${index + 1} service or description`}
          placeholder="Click to pick or type service / product..."
          value={item.description}
          onFocus={() => setOpen(true)}
          onBlur={(e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.relatedTarget)) {
              setOpen(false);
            }
          }}
          onChange={(v) => {
            onChangeDescription(v);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
        />
      </div>

      {open && (
        <div
          role="listbox"
          aria-label={`Service options for item ${index + 1}`}
          onMouseDown={(e) => e.preventDefault()}
          className={`wt-surface-elevated ${style({
            position: 'absolute',
            top: '[calc(100% + 4px)]',
            left: 0,
            right: 0,
            zIndex: 60,
            backgroundColor: 'elevated',
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: 'gray-300',
            borderRadius: 'lg',
            boxShadow: 'elevated',
            maxHeight: '[240px]',
            overflowY: 'auto',
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 4
          })}`}
        >
          {filteredServices.map((svc) => (
            <button
              key={svc.id}
              type="button"
              role="option"
              aria-selected={String(svc.name || '').trim().toLowerCase() === q}
              onClick={() => {
                onSelectService(svc);
                setOpen(false);
              }}
              style={{
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                padding: '7px 10px',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(128, 128, 128, 0.14)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <span style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {svc.name}
                </span>
                <Badge variant="neutral" fillStyle="subtle" size="S">
                  {svc.type === 'product' ? 'Product' : 'Service'}
                </Badge>
              </span>
              {svc.price && (
                <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.85, flexShrink: 0 }}>
                  {formatMoney(svc.price, currency)}
                </span>
              )}
            </button>
          ))}

          {filteredServices.length === 0 && !trimmed && (
            <div style={{ padding: '8px 10px', fontSize: 12, opacity: 0.72 }}>
              No saved products/services yet. Type a name below to create one or enter manually.
            </div>
          )}

          {trimmed && !hasExactMatch && (
            <div
              style={{
                marginTop: filteredServices.length > 0 ? 4 : 0,
                paddingTop: filteredServices.length > 0 ? 6 : 0,
                borderTop: filteredServices.length > 0 ? '1px solid rgba(128, 128, 128, 0.2)' : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                flexWrap: 'wrap'
              }}
            >
              <Button
                variant="accent"
                size="S"
                UNSAFE_style={{ flex: 1, justifyContent: 'flex-start' }}
                onPress={() => {
                  onCreateService(trimmed, newType);
                  setOpen(false);
                }}
              >
                <Add />
                <Text>{`Create "${trimmed}" (${newType === 'product' ? 'Product' : 'Service'})`}</Text>
              </Button>
              <ActionButton
                size="S"
                aria-label="Toggle new item type between service and product"
                onPress={() => setNewType((t) => (t === 'service' ? 'product' : 'service'))}
              >
                {newType === 'service' ? 'Switch to Product' : 'Switch to Service'}
              </ActionButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function BillingWidget({ state, docType = 'invoice', prefillClient = null, onClearPrefillClient, onUpdateState, onNavigateSection, showToast }) {
  const isQuote = docType === 'quote';
  const collectionKey = isQuote ? 'quotes' : 'invoices';
  const docs = state[collectionKey] || [];
  const leads = state.leads || [];
  const clients = state.clients || [];
  const services = state.services || [];
  const currency = state.settings?.currency || 'USD';
  const statuses = isQuote ? QUOTE_STATUSES : INVOICE_STATUSES;
  const statusMap = Object.fromEntries(statuses.map((s) => [s.id, s]));

  const [editingDoc, setEditingDoc] = useState(() => {
    if (!prefillClient) return null;
    const blank = createBlankDoc(docs, docType);
    return {
      ...blank,
      clientId: prefillClient.id || '',
      clientName: prefillClient.name || '',
      clientCompany: prefillClient.company || '',
      clientEmail: [prefillClient.email, prefillClient.phone].filter(Boolean).join(' · '),
      clientAddress: prefillClient.address || ''
    };
  });
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(() => todayIsoDate(0));
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payNote, setPayNote] = useState('');
  const previewStageRef = useRef(null);
  const [previewStageWidth, setPreviewStageWidth] = useState(560);

  const isEditorOpen = Boolean(editingDoc);
  useEffect(() => {
    const el = previewStageRef.current;
    if (!el || !isEditorOpen) return;
    const sync = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 0) setPreviewStageWidth(w);
    };
    sync();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(sync);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [isEditorOpen]);

  React.useEffect(() => {
    if (!prefillClient) return;
    const blank = createBlankDoc(docs, docType);
    setEditingDoc({
      ...blank,
      clientId: prefillClient.id || '',
      clientName: prefillClient.name || '',
      clientCompany: prefillClient.company || '',
      clientEmail: [prefillClient.email, prefillClient.phone].filter(Boolean).join(' · '),
      clientAddress: prefillClient.address || ''
    });
    onClearPrefillClient?.();
  }, [prefillClient]);

  const livePreviewHtml = useMemo(() => {
    if (!editingDoc) return '';
    return buildDocumentHtml(editingDoc, state);
  }, [editingDoc, state]);

  const totalAmountAll = useMemo(
    () => docs.reduce((sum, d) => sum + calculateDocTotals(d).total, 0),
    [docs]
  );

  const openNewBuilder = (template = 'modern') => {
    const blank = createBlankDoc(docs, docType);
    blank.template = template;
    setEditingDoc(blank);
  };

  const handleSaveDoc = async () => {
    if (!editingDoc) return;
    const saved = { ...editingDoc, updatedAt: Date.now() };
    await onUpdateState((draft) => {
      draft[collectionKey] = draft[collectionKey] || [];
      const idx = draft[collectionKey].findIndex((d) => d.id === saved.id);
      if (idx >= 0) draft[collectionKey][idx] = saved;
      else draft[collectionKey].unshift(saved);
    });
    showToast(`${isQuote ? 'Quotation' : 'Invoice'} ${saved.number} saved!`, 'positive');
    setEditingDoc(saved);
  };

  const handleConvertToInvoice = async (quote) => {
    const invs = state.invoices || [];
    const converted = {
      ...structuredClone(quote),
      id: makeId('inv'),
      docType: 'invoice',
      number: nextDocumentNumber(invs, 'invoice'),
      status: 'draft',
      issueDate: todayIsoDate(0),
      dueDate: todayIsoDate(14),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await onUpdateState((draft) => {
      draft.invoices = draft.invoices || [];
      draft.invoices.unshift(converted);
    });
    showToast(`Converted to Invoice ${converted.number}!`, 'positive');
    onNavigateSection?.('invoices');
  };

  const handleDuplicate = async (doc) => {
    const copy = {
      ...structuredClone(doc),
      id: makeId(isQuote ? 'quo' : 'inv'),
      number: nextDocumentNumber(docs, docType),
      status: 'draft',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await onUpdateState((draft) => {
      draft[collectionKey] = draft[collectionKey] || [];
      draft[collectionKey].unshift(copy);
    });
    showToast(`Duplicated as ${copy.number}!`, 'positive');
  };

  const { confirmDialog, requestDelete } = useConfirmDelete();

  const handleDeleteOne = (doc) => {
    requestDelete({
      title: `Delete ${isQuote ? 'Quotation' : 'Invoice'} ${doc.number}?`,
      message: 'This document and any recorded payments will be permanently deleted.',
      confirmLabel: `Delete ${doc.number}`,
      onConfirm: async () => {
        await onUpdateState((draft) => {
          draft[collectionKey] = (draft[collectionKey] || []).filter((d) => d.id !== doc.id);
        });
        setSelectedIds((prev) => prev.filter((x) => x !== doc.id));
        showToast(`Deleted ${doc.number}.`);
      }
    });
  };

  const selectedDocs = docs.filter((d) => selectedIds.includes(d.id));

  if (editingDoc) {
    const totals = calculateDocTotals(editingDoc);
    const paperSpec = getPaperSizeSpec(editingDoc.paperSize);
    return (
      <article
        aria-label={isQuote ? 'Quotation builder' : 'Invoice builder'}
        className={style({
          gridColumnEnd: 'span 12',
          backgroundColor: 'layer-2',
          borderRadius: 'xl',
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: 'gray-200',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        })}
      >
        <div className="wt-section-sticky-header">
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
            <ActionButton size="S" onPress={() => setEditingDoc(null)}>
              <ChevronLeft />
              <Text>All {isQuote ? 'Quotations' : 'Invoices'}</Text>
            </ActionButton>
            <Text styles={style({ font: 'title', fontWeight: 'bold' })}>
              {isQuote ? 'Quotation Builder' : 'Invoice Builder'} · {editingDoc.number}
            </Text>
            <Badge variant="positive" fillStyle="subtle" size="S">
              {formatMoney(totals.total, currency)}
            </Badge>
          </div>

          <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
            <Button
              variant="secondary"
              size="S"
              onPress={() => {
                exportDocumentHtml(editingDoc, state);
                showToast(`Exported ${editingDoc.number}.html!`, 'positive');
              }}
            >
              <Download />
              <Text>Export HTML</Text>
            </Button>
            <Button
              variant="secondary"
              size="S"
              onPress={() => exportDocumentPdf(editingDoc, state)}
            >
              <Print />
              <Text>Export PDF</Text>
            </Button>
            <Button variant="accent" size="S" onPress={handleSaveDoc}>
              <Text>Save {isQuote ? 'Quotation' : 'Invoice'}</Text>
            </Button>
          </div>
        </div>

        <Divider size="S" />

        {/* Split Editor + Live Output Design Preview */}
        <div
          className={style({
            display: 'grid',
            gridTemplateColumns: { default: '1fr', lg: '[minmax(0, 1.05fr) minmax(0, 0.95fr)]' },
            gap: 20,
            alignItems: 'start'
          })}
        >
          {/* Left Form */}
          <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
              <Text styles={style({ font: 'ui-sm', color: 'neutral-subdued', fontWeight: 'bold' })}>
                Output Design Template
              </Text>
              <SegmentedControl
                aria-label="Output design template"
                selectedKey={editingDoc.template}
                onSelectionChange={(k) => setEditingDoc((prev) => ({ ...prev, template: String(k) }))}
              >
                {DOC_TEMPLATES.map((t) => (
                  <SegmentedControlItem key={t.id} id={t.id}>
                    {t.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>

            <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 })}>
              <TextField
                label={isQuote ? 'Quotation #' : 'Invoice #'}
                value={editingDoc.number}
                onChange={(v) => setEditingDoc((prev) => ({ ...prev, number: v }))}
              />
              <Picker
                label="Status"
                selectedKey={editingDoc.status}
                onSelectionChange={(k) => setEditingDoc((prev) => ({ ...prev, status: String(k) }))}
              >
                {statuses.map((s) => (
                  <PickerItem key={s.id} id={s.id}>
                    {s.label}
                  </PickerItem>
                ))}
              </Picker>
              <TextField
                label="Issue Date"
                type="date"
                value={editingDoc.issueDate}
                onChange={(v) => setEditingDoc((prev) => ({ ...prev, issueDate: v }))}
              />
              <TextField
                label={isQuote ? 'Valid Until' : 'Due Date'}
                type="date"
                value={editingDoc.dueDate}
                onChange={(v) => setEditingDoc((prev) => ({ ...prev, dueDate: v }))}
              />
            </div>

            {/* Client Section + Prefill from Lead */}
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 12 })}>
              <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Client / Bill To</Text>
                <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                  {clients.length > 0 && (
                    <Picker
                      aria-label="Select saved Client"
                      placeholder="Fill from Client..."
                      selectedKey={editingDoc.clientId || null}
                      onSelectionChange={(k) => {
                        const cli = clients.find((c) => c.id === String(k));
                        if (!cli) return;
                        setEditingDoc((prev) => ({
                          ...prev,
                          clientId: cli.id,
                          clientName: cli.name || prev.clientName,
                          clientCompany: cli.company || prev.clientCompany,
                          clientEmail: [cli.email, cli.phone].filter(Boolean).join(' · ') || prev.clientEmail,
                          clientAddress: cli.address || prev.clientAddress
                        }));
                      }}
                      styles={style({ width: 180 })}
                    >
                      {clients.map((c) => (
                        <PickerItem key={c.id} id={c.id}>
                          {c.company ? `${c.name} (${c.company})` : c.name}
                        </PickerItem>
                      ))}
                    </Picker>
                  )}
                  {leads.length > 0 && (
                    <Picker
                      aria-label="Prefill client from Lead"
                      placeholder="Fill from Lead..."
                      onSelectionChange={(k) => {
                        const lead = leads.find((l) => l.id === String(k));
                        if (!lead) return;
                        setEditingDoc((prev) => ({
                          ...prev,
                          clientName: lead.name || prev.clientName,
                          clientEmail: lead.contact || prev.clientEmail
                        }));
                      }}
                      styles={style({ width: 180 })}
                    >
                      {leads.map((l) => (
                        <PickerItem key={l.id} id={l.id}>
                          {l.name}
                        </PickerItem>
                      ))}
                    </Picker>
                  )}
                </div>
              </div>

              <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 })}>
                <TextField
                  label="Client Name"
                  placeholder="Acme Corp"
                  value={editingDoc.clientName}
                  onChange={(v) => setEditingDoc((prev) => ({ ...prev, clientName: v }))}
                />
                <TextField
                  label="Company (Optional)"
                  placeholder="Acme Holdings LLC"
                  value={editingDoc.clientCompany}
                  onChange={(v) => setEditingDoc((prev) => ({ ...prev, clientCompany: v }))}
                />
                <TextField
                  label="Client Email / Phone"
                  placeholder="billing@acme.io"
                  value={editingDoc.clientEmail}
                  onChange={(v) => setEditingDoc((prev) => ({ ...prev, clientEmail: v }))}
                />
                <TextField
                  label="Client Address"
                  placeholder="New York, NY"
                  value={editingDoc.clientAddress}
                  onChange={(v) => setEditingDoc((prev) => ({ ...prev, clientAddress: v }))}
                />
              </div>
            </div>

            {/* Line Items */}
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 12 })}>
              <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Line Items</Text>
                <ActionButton
                  size="S"
                  onPress={() =>
                    setEditingDoc((prev) => ({
                      ...prev,
                      items: [...prev.items, { id: makeId('itm'), description: '', qty: 1, rate: '' }]
                    }))
                  }
                >
                  <Add />
                  <Text>Add Row</Text>
                </ActionButton>
              </div>

              <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                {editingDoc.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className={style({
                      display: 'grid',
                      gridTemplateColumns: { default: '[minmax(0, 1fr) minmax(0, 1fr)]', sm: '[minmax(0, 1fr) 80px 110px 36px]' },
                      gap: 8,
                      alignItems: 'end'
                    })}
                  >
                    <LineItemServiceCombobox
                      item={item}
                      index={idx}
                      services={services}
                      currency={currency}
                      onChangeDescription={(v) =>
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: prev.items.map((x) => (x.id === item.id ? { ...x, description: v } : x))
                        }))
                      }
                      onSelectService={(svc) =>
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: prev.items.map((x) =>
                            x.id === item.id
                              ? { ...x, description: svc.name, rate: svc.price ? String(svc.price) : x.rate }
                              : x
                          )
                        }))
                      }
                      onCreateService={async (newName, itemType) => {
                        const rawRate = String(item.rate || '').trim();
                        const created = {
                          id: makeId('svc'),
                          name: newName,
                          type: itemType,
                          price: rawRate
                        };
                        await onUpdateState((draft) => {
                          draft.services = draft.services || [];
                          if (!draft.services.some((s) => String(s.name || '').trim().toLowerCase() === newName.toLowerCase())) {
                            draft.services.push(created);
                          }
                        });
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: prev.items.map((x) =>
                            x.id === item.id ? { ...x, description: newName } : x
                          )
                        }));
                        showToast(`Added "${newName}" to Products & Services!`, 'positive');
                      }}
                    />
                    <TextField
                      aria-label={`Item ${idx + 1} quantity`}
                      placeholder="Qty"
                      value={String(item.qty)}
                      onChange={(v) =>
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: prev.items.map((x) => (x.id === item.id ? { ...x, qty: v } : x))
                        }))
                      }
                    />
                    <TextField
                      aria-label={`Item ${idx + 1} rate`}
                      placeholder={`Rate (${currency})`}
                      value={String(item.rate)}
                      onChange={(v) =>
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: prev.items.map((x) => (x.id === item.id ? { ...x, rate: v } : x))
                        }))
                      }
                    />
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label="Remove line item"
                      onPress={() =>
                        requestDelete({
                          title: 'Delete line item?',
                          message: item.description ? `Remove "${item.description}" from this document?` : 'Remove this line item?',
                          confirmLabel: 'Remove Item',
                          onConfirm: () =>
                            setEditingDoc((prev) => ({
                              ...prev,
                              items: prev.items.filter((x) => x.id !== item.id)
                            }))
                        })
                      }
                    >
                      <Delete />
                    </ActionButton>
                  </div>
                ))}
              </div>
            </div>

            <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 })}>
              <TextField
                label="Tax Rate (%)"
                value={String(editingDoc.taxRate)}
                onChange={(v) => setEditingDoc((prev) => ({ ...prev, taxRate: v }))}
              />
              <TextField
                label={`Discount (${currency})`}
                value={String(editingDoc.discount)}
                onChange={(v) => setEditingDoc((prev) => ({ ...prev, discount: v }))}
              />
            </div>

            <TextArea
              label="Notes & Payment Terms"
              value={editingDoc.notes}
              onChange={(v) => setEditingDoc((prev) => ({ ...prev, notes: v }))}
            />

            {!isQuote && (
              <div
                aria-label="Invoice payment tracking"
                className={style({
                  padding: 16,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                })}
              >
                <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Payment Tracking</Text>
                  <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                    <Badge variant="positive" fillStyle="subtle" size="S">
                      Paid: {formatMoney(totals.amountPaid, currency)}
                    </Badge>
                    <Badge variant={totals.balanceDue > 0 ? 'notice' : 'positive'} fillStyle="subtle" size="S">
                      Balance: {formatMoney(totals.balanceDue, currency)}
                    </Badge>
                  </div>
                </div>

                <ProgressBar
                  aria-label="Invoice payment progress"
                  value={totals.total > 0 ? Math.min(100, Math.round((totals.amountPaid / totals.total) * 100)) : 0}
                  styles={style({ width: 'full' })}
                />

                <div className={style({ display: 'grid', gridTemplateColumns: '[repeat(auto-fit, minmax(min(100%, 120px), 1fr))]', gap: 8, alignItems: 'end' })}>
                  <TextField
                    label={`Amount (${currency})`}
                    placeholder={String(Math.max(0, Math.round(totals.balanceDue)))}
                    value={payAmount}
                    onChange={setPayAmount}
                  />
                  <Picker label="Method" selectedKey={payMethod} onSelectionChange={(k) => setPayMethod(String(k))}>
                    <PickerItem id="Bank Transfer">Bank Transfer</PickerItem>
                    <PickerItem id="Card">Card</PickerItem>
                    <PickerItem id="UPI">UPI</PickerItem>
                    <PickerItem id="PayPal">PayPal</PickerItem>
                    <PickerItem id="Cash">Cash</PickerItem>
                  </Picker>
                  <TextField label="Date" type="date" value={payDate} onChange={setPayDate} />
                  <TextField label="Ref / Note" placeholder="TXN ID..." value={payNote} onChange={setPayNote} />
                  <Button
                    variant="secondary"
                    size="S"
                    onPress={() => {
                      const val = parseMoneyValue(payAmount);
                      if (val <= 0) return showToast('Enter a valid payment amount.', 'negative');
                      const entry = {
                        id: makeId('pay'),
                        amount: val,
                        method: payMethod,
                        date: payDate || todayIsoDate(0),
                        note: payNote.trim(),
                        createdAt: Date.now()
                      };
                      setEditingDoc((prev) => {
                        const nextPayments = [...(prev.payments || []), entry];
                        const nextTotals = calculateDocTotals({ ...prev, payments: nextPayments });
                        return {
                          ...prev,
                          payments: nextPayments,
                          status: nextTotals.balanceDue <= 0 ? 'paid' : prev.status === 'draft' ? 'sent' : prev.status
                        };
                      });
                      setPayAmount('');
                      setPayNote('');
                      showToast('Payment recorded! Click Save Invoice to persist.', 'positive');
                    }}
                  >
                    <Add />
                    <Text>Record Payment</Text>
                  </Button>
                </div>

                {(editingDoc.payments || []).length > 0 && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                    {editingDoc.payments.map((p) => (
                      <div
                        key={p.id}
                        className={style({
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          paddingX: 12,
                          paddingY: 8,
                          borderRadius: 'default',
                          backgroundColor: 'layer-2'
                        })}
                      >
                        <Text styles={style({ font: 'body-xs' })}>
                          {p.date} · {p.method}{p.note ? ` (${p.note})` : ''}
                        </Text>
                        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                          <Text styles={style({ font: 'body-xs', fontWeight: 'bold' })}>
                            {formatMoney(p.amount, currency)}
                          </Text>
                          <ActionButton
                            isQuiet
                            size="S"
                            aria-label="Remove payment"
                            onPress={() =>
                              requestDelete({
                                title: 'Remove recorded payment?',
                                message: `Remove ${p.date} payment (${formatMoney(p.amount, currency)}) from this invoice?`,
                                confirmLabel: 'Remove Payment',
                                onConfirm: () =>
                                  setEditingDoc((prev) => ({
                                    ...prev,
                                    payments: (prev.payments || []).filter((x) => x.id !== p.id)
                                  }))
                              })
                            }
                          >
                            <Delete />
                          </ActionButton>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Live Preview iframe with Paper Size Tabs */}
          <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
            <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                Live Preview ({DOC_TEMPLATES.find((t) => t.id === editingDoc.template)?.label || 'Modern'})
              </Text>
              <Badge variant="neutral" fillStyle="subtle" size="S">
                {paperSpec.label} · {paperSpec.dimensions}
              </Badge>
            </div>

            <Tabs
              aria-label="Paper size"
              density="compact"
              selectedKey={paperSpec.id}
              onSelectionChange={(key) =>
                setEditingDoc((prev) => ({ ...prev, paperSize: String(key) }))
              }
            >
              <TabList>
                {PAPER_SIZES.map((paper) => (
                  <Tab key={paper.id} id={paper.id}>
                    {paper.label}
                  </Tab>
                ))}
              </TabList>
            </Tabs>

            <div
              ref={previewStageRef}
              aria-label={`Paper preview ${paperSpec.label}`}
              className={`wt-subcard ${style({
                padding: { default: 8, sm: 16 },
                borderRadius: 'lg',
                backgroundColor: 'layer-1',
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: 'gray-200',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'start',
                overflow: 'visible'
              })}`}
            >
              {(() => {
                const availableW = Math.max(240, previewStageWidth - 32);
                const refWidth = availableW < 420 ? paperSpec.maxWidthPx : 816;
                const sheetScale = Math.min(1, availableW / refWidth);
                const scaledW = Math.round(paperSpec.maxWidthPx * sheetScale);
                const scaledH = Math.round(paperSpec.maxHeightPx * sheetScale);
                return (
                  <div
                    data-paper-sheet={paperSpec.id}
                    style={{
                      width: scaledW,
                      height: scaledH,
                      aspectRatio: paperSpec.aspectRatio,
                      borderRadius: 6,
                      overflow: 'hidden',
                      border: '1px solid rgba(15, 23, 42, 0.16)',
                      boxShadow: '0 10px 28px rgba(15, 23, 42, 0.22)',
                      background: '#ffffff',
                      flexShrink: 0,
                      transition: 'width 180ms ease, height 180ms ease'
                    }}
                  >
                    <iframe
                      title="Live invoice or quotation preview"
                      srcDoc={livePreviewHtml}
                      style={{
                        width: paperSpec.maxWidthPx,
                        height: paperSpec.maxHeightPx,
                        border: 'none',
                        display: 'block',
                        transform: `scale(${sheetScale})`,
                        transformOrigin: 'top left',
                        background: '#ffffff'
                      }}
                    />
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
        {confirmDialog}
      </article>
    );
  }

  return (
    <article
      aria-label={isQuote ? 'Quotations' : 'Invoices'}
      className={style({
        gridColumnEnd: 'span 12',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 20,
        minHeight: '[540px]',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      })}
    >
      <div className="wt-section-sticky-header">
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <FileIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>
            {isQuote ? 'Quotations' : 'Invoices'}
          </Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {docs.length}
          </Badge>
          {totalAmountAll > 0 && (
            <Badge variant="positive" fillStyle="subtle" size="S">
              {formatMoney(totalAmountAll, currency)} total
            </Badge>
          )}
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

          <Button variant="accent" size="S" onPress={() => openNewBuilder('modern')}>
            <Add />
            <Text>New {isQuote ? 'Quotation' : 'Invoice'}</Text>
          </Button>
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={docs.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(docs.map((d) => d.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              `${collectionKey}-export.csv`,
              [
                { header: 'Number', accessor: 'number' },
                { header: 'Client', accessor: 'clientName' },
                { header: 'Email', accessor: 'clientEmail' },
                { header: 'Template', accessor: 'template' },
                { header: 'Status', accessor: 'status' },
                { header: 'Total', accessor: (d) => calculateDocTotals(d).total }
              ],
              selectedDocs
            );
            showToast(`Exported ${selectedDocs.length} ${collectionKey} as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson(`${collectionKey}-export.json`, selectedDocs);
            showToast(`Exported ${selectedDocs.length} ${collectionKey} as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft[collectionKey] = (draft[collectionKey] || []).filter((d) => !selectedIds.includes(d.id));
            });
            showToast(`Deleted ${selectedIds.length} ${collectionKey}.`);
            setSelectedIds([]);
          }}
          extraActions={
            <ActionButton
              size="S"
              isDisabled={selectedIds.length === 0}
              onPress={async () => {
                const targetStatus = isQuote ? 'accepted' : 'paid';
                await onUpdateState((draft) => {
                  for (const d of draft[collectionKey] || []) {
                    if (selectedIds.includes(d.id)) d.status = targetStatus;
                  }
                });
                showToast(`Marked ${selectedIds.length} as ${isQuote ? 'Accepted' : 'Paid'}!`, 'positive');
              }}
            >
              <Text>Mark {isQuote ? 'Accepted' : 'Paid'}</Text>
            </ActionButton>
          }
        />
      )}

      {docs.length === 0 ? (
        <div
          className={style({
            padding: 24,
            borderRadius: 'lg',
            backgroundColor: 'layer-1',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            flexGrow: 1,
            textAlign: 'center'
          })}
        >
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>
            Create your first {isQuote ? 'Quotation' : 'Invoice'}
          </Text>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Pick Simple, Corporate, Creative, or Modern templates and export as HTML or PDF.
          </Text>
          <Button variant="accent" size="M" onPress={() => openNewBuilder('modern')}>
            <Add />
            <Text>{isQuote ? 'Create Quotation' : 'Create Invoice'}</Text>
          </Button>
        </div>
      ) : (
        <div
          className={style({
            display: 'grid',
            gridTemplateColumns: '[repeat(auto-fill, minmax(min(100%, 300px), 1fr))]',
            gap: 12,
            alignContent: 'start'
          })}
        >
          {docs.map((doc) => {
            const totals = calculateDocTotals(doc);
            const meta = statusMap[doc.status] || statuses[0];
            const isChecked = selectedIds.includes(doc.id);
            return (
              <div
                key={doc.id}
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
                <div className={style({ display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: 8 })}>
                  <div className={style({ display: 'flex', alignItems: 'start', gap: 8, minWidth: 0 })}>
                    {selectMode && (
                      <Checkbox
                        aria-label={`Select ${doc.number}`}
                        isSelected={isChecked}
                        onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, doc.id))}
                      />
                    )}
                    <div className={style({ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 })}>
                      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{doc.number}</Text>
                        <Badge variant={meta.variant} fillStyle="subtle" size="S">
                          {meta.label}
                        </Badge>
                        {!isQuote && totals.amountPaid > 0 && totals.balanceDue > 0 && (
                          <Badge variant="notice" fillStyle="subtle" size="S">
                            Paid {formatMoney(totals.amountPaid, currency)}
                          </Badge>
                        )}
                        <Badge variant="neutral" fillStyle="subtle" size="S">
                          {doc.template || 'modern'}
                        </Badge>
                      </div>
                      <Text styles={style({ font: 'body-sm', color: 'neutral-subdued', truncate: true })}>
                        {doc.clientName || 'Unnamed Client'} · {doc.dueDate}
                      </Text>
                    </div>
                  </div>

                  <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
                    {formatMoney(totals.total, currency)}
                  </Text>
                </div>

                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                  <ActionButton size="S" onPress={() => setEditingDoc(structuredClone(doc))}>
                    <Edit />
                    <Text>Edit</Text>
                  </ActionButton>
                  <ActionButton
                    size="S"
                    onPress={() => {
                      exportDocumentHtml(doc, state);
                      showToast(`Exported ${doc.number}.html!`, 'positive');
                    }}
                  >
                    <Download />
                    <Text>HTML</Text>
                  </ActionButton>
                  <ActionButton size="S" onPress={() => exportDocumentPdf(doc, state)}>
                    <Print />
                    <Text>PDF</Text>
                  </ActionButton>
                  {isQuote && (
                    <ActionButton size="S" onPress={() => handleConvertToInvoice(doc)}>
                      <FileConvert />
                      <Text>To Invoice</Text>
                    </ActionButton>
                  )}
                  <ActionButton isQuiet size="S" aria-label={`Duplicate ${doc.number}`} onPress={() => handleDuplicate(doc)}>
                    <Duplicate />
                  </ActionButton>
                  <ActionButton isQuiet size="S" aria-label={`Delete ${doc.number}`} onPress={() => handleDeleteOne(doc)}>
                    <Delete />
                  </ActionButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {confirmDialog}
    </article>
  );
}
