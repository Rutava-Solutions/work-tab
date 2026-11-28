import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Divider,
  Picker,
  PickerItem,
  SegmentedControl,
  SegmentedControlItem,
  Tab,
  TabList,
  Tabs,
  Text,
  TextArea,
  TextField,
  ToggleButton
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import ChevronLeft from '@react-spectrum/s2/icons/ChevronLeft';
import Delete from '@react-spectrum/s2/icons/Delete';
import Download from '@react-spectrum/s2/icons/Download';
import Duplicate from '@react-spectrum/s2/icons/Duplicate';
import Edit from '@react-spectrum/s2/icons/Edit';
import FileIcon from '@react-spectrum/s2/icons/File';
import FileConvert from '@react-spectrum/s2/icons/FileConvert';
import ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import Print from '@react-spectrum/s2/icons/Print';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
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
    clientName: '',
    clientCompany: '',
    clientEmail: '',
    clientAddress: '',
    items: [{ id: makeId('itm'), description: '', qty: 1, rate: '' }],
    taxRate: '0',
    discount: '0',
    notes: docType === 'quote' ? 'Valid for 30 days. 50% deposit upon acceptance.' : 'Thank you for your business. Payment due within 14 days.',
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

export function BillingWidget({ state, docType = 'invoice', onUpdateState, onNavigateSection, showToast }) {
  const isQuote = docType === 'quote';
  const collectionKey = isQuote ? 'quotes' : 'invoices';
  const docs = state[collectionKey] || [];
  const leads = state.leads || [];
  const services = state.services || [];
  const currency = state.settings?.currency || 'USD';
  const statuses = isQuote ? QUOTE_STATUSES : INVOICE_STATUSES;
  const statusMap = Object.fromEntries(statuses.map((s) => [s.id, s]));

  const [editingDoc, setEditingDoc] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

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

  const handleDeleteOne = async (id) => {
    await onUpdateState((draft) => {
      draft[collectionKey] = (draft[collectionKey] || []).filter((d) => d.id !== id);
    });
    setSelectedIds((prev) => prev.filter((x) => x !== id));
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
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' })}>
            <ActionButton size="S" onPress={() => setEditingDoc(null)}>
              <ChevronLeft />
              <Text>All {isQuote ? 'Quotations' : 'Invoices'}</Text>
            </ActionButton>
            <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
              {isQuote ? 'Quotation Builder' : 'Invoice Builder'} · {editingDoc.number}
            </Text>
            <Badge variant="positive" fillStyle="subtle">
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
                    styles={style({ width: 200 })}
                  >
                    {leads.map((l) => (
                      <PickerItem key={l.id} id={l.id}>
                        {l.name}
                      </PickerItem>
                    ))}
                  </Picker>
                )}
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
                <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                  {services.length > 0 && (
                    <Picker
                      aria-label="Quick add from Products & Services"
                      placeholder="+ From Services"
                      onSelectionChange={(k) => {
                        const svc = services.find((s) => s.id === String(k));
                        if (!svc) return;
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: [
                            ...prev.items.filter((x) => x.description.trim() || x.rate),
                            { id: makeId('itm'), description: svc.name, qty: 1, rate: svc.price || '0' }
                          ]
                        }));
                      }}
                      styles={style({ width: 180 })}
                    >
                      {services.map((s) => (
                        <PickerItem key={s.id} id={s.id}>
                          {s.price ? `${s.name} (${formatMoney(s.price, currency)})` : s.name}
                        </PickerItem>
                      ))}
                    </Picker>
                  )}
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
                    <TextField
                      aria-label={`Item ${idx + 1} description`}
                      placeholder="Service or deliverable..."
                      value={item.description}
                      onChange={(v) =>
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: prev.items.map((x) => (x.id === item.id ? { ...x, description: v } : x))
                        }))
                      }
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
                        setEditingDoc((prev) => ({
                          ...prev,
                          items: prev.items.filter((x) => x.id !== item.id)
                        }))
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
              aria-label={`Paper preview ${paperSpec.label}`}
              className={style({
                padding: { default: 8, sm: 16 },
                borderRadius: 'lg',
                backgroundColor: 'layer-1',
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: 'gray-200',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'start',
                overflow: 'auto',
                minHeight: { default: '[440px]', sm: '[620px]' }
              })}
            >
              <iframe
                title="Live invoice or quotation preview"
                srcDoc={livePreviewHtml}
                style={{
                  width: paperSpec.previewWidthPct,
                  height: paperSpec.previewHeightPx,
                  borderRadius: 6,
                  border: '1px solid rgba(15, 23, 42, 0.14)',
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.16)',
                  background: '#ffffff',
                  transition: 'width 180ms ease, height 180ms ease'
                }}
              />
            </div>
          </div>
        </div>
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
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <FileIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>
            {isQuote ? 'Quotation Builder' : 'Invoice Builder'}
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
            <Text>Create Template</Text>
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
                  <ActionButton isQuiet size="S" aria-label={`Delete ${doc.number}`} onPress={() => handleDeleteOne(doc.id)}>
                    <Delete />
                  </ActionButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
