import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Picker,
  PickerItem,
  SegmentedControl,
  SegmentedControlItem,
  StatusLight,
  Text,
  TextField,
  ToggleButton
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import CommentIcon from '@react-spectrum/s2/icons/Comment';
import Copy from '@react-spectrum/s2/icons/Copy';
import Delete from '@react-spectrum/s2/icons/Delete';
import ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import Settings from '@react-spectrum/s2/icons/Settings';
import UserGroup from '@react-spectrum/s2/icons/UserGroup';
import ViewGrid from '@react-spectrum/s2/icons/ViewGrid';
import ViewList from '@react-spectrum/s2/icons/ViewList';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { LEAD_STAGES, STAGE_META } from '../components/LeadDetailModal.jsx';
import { formatMoney, parseMoneyValue } from '../utils/currency.js';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

const fullCardClass = style({
  gridColumnEnd: 'span 12',
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  minHeight: '[560px]',
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

const compactCardClass = style({
  gridColumnEnd: 'span 12',
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  height: '[420px]',
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

/**
 * Create a clean, crisp floating drag preview node so Chrome renders the dragged card
 * cleanly without capturing clipped parent scrollbars or dark backdrop bleed.
 */
function attachCleanDragPreview(e, lead, currency) {
  if (!e.dataTransfer) return;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', lead.id);

  const ghost = document.createElement('div');
  ghost.style.position = 'fixed';
  ghost.style.top = '-9999px';
  ghost.style.left = '-9999px';
  ghost.style.width = '240px';
  ghost.style.padding = '12px 14px';
  ghost.style.borderRadius = '12px';
  ghost.style.background = '#1f2433';
  ghost.style.color = '#f8fafc';
  ghost.style.border = '1px solid #4f6ef7';
  ghost.style.boxShadow = '0 14px 30px rgba(0,0,0,0.42)';
  ghost.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ghost.style.pointerEvents = 'none';

  const title = document.createElement('div');
  title.style.fontWeight = '700';
  title.style.fontSize = '14px';
  title.style.whiteSpace = 'nowrap';
  title.style.overflow = 'hidden';
  title.style.textOverflow = 'ellipsis';
  title.textContent = lead.name;
  ghost.appendChild(title);

  const subBits = [
    Number(lead.value) > 0 ? formatMoney(lead.value, currency) : '',
    lead.serviceName || lead.contact || 'Move stage'
  ].filter(Boolean);
  const sub = document.createElement('div');
  sub.style.fontSize = '12px';
  sub.style.color = '#cbd5e1';
  sub.style.marginTop = '4px';
  sub.style.whiteSpace = 'nowrap';
  sub.style.overflow = 'hidden';
  sub.style.textOverflow = 'ellipsis';
  sub.textContent = subBits.join(' · ');
  ghost.appendChild(sub);

  document.body.appendChild(ghost);
  e.dataTransfer.setDragImage(ghost, 24, 24);
  requestAnimationFrame(() => ghost.remove());
}

export function LeadsWidget({
  state,
  onUpdateState,
  onOpenServiceSettings,
  onOpenLeadDetail,
  showToast,
  fullPage = false
}) {
  const [filter, setFilter] = useState('all');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [serviceId, setServiceId] = useState('none');
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const viewMode = state.settings?.leadsViewMode === 'list' ? 'list' : 'kanban';
  const currency = state.settings?.currency || 'USD';
  const services = state.services || [];
  const leads = state.leads || [];
  const selectedLeads = leads.filter((l) => selectedIds.includes(l.id));

  const totalPipelineValue = useMemo(
    () => leads.reduce((sum, l) => sum + parseMoneyValue(l.value), 0),
    [leads]
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return leads;
    return leads.filter((l) => l.status === filter);
  }, [leads, filter]);

  const handleSetViewMode = (mode) => {
    const next = mode === 'list' ? 'list' : 'kanban';
    onUpdateState((draft) => {
      draft.settings.leadsViewMode = next;
    });
  };

  const handleMoveStage = (leadId, stage) => {
    onUpdateState((draft) => {
      const target = draft.leads.find((x) => x.id === leadId);
      if (target) target.status = stage;
    });
  };

  const { confirmDialog, requestDelete } = useConfirmDelete();

  const handleDeleteLead = (leadId) => {
    const target = leads.find((x) => x.id === leadId);
    requestDelete({
      title: `Delete lead "${target?.name || 'Lead'}"?`,
      message: 'This removes the lead and its comments from your pipeline.',
      confirmLabel: 'Delete Lead',
      onConfirm: () =>
        onUpdateState((draft) => {
          draft.leads = draft.leads.filter((x) => x.id !== leadId);
        })
    });
  };

  const handleAddLead = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      showToast('Enter a lead name first.', 'negative');
      return;
    }

    const pickedService = services.find((s) => s.id === serviceId);
    await onUpdateState((draft) => {
      draft.leads.unshift({
        id: makeId('lead'),
        name: trimmedName,
        contact: contact.trim(),
        value: parseMoneyValue(valueInput),
        serviceId: pickedService ? pickedService.id : '',
        serviceName: pickedService ? pickedService.name : '',
        status: 'new',
        comments: [],
        createdAt: Date.now()
      });
    });

    setName('');
    setContact('');
    setValueInput('');
    showToast('Lead added to pipeline!', 'positive');
  };

  return (
    <article aria-label="Lead management" className={fullPage ? fullCardClass : compactCardClass}>
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <UserGroup />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Lead Management</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {leads.length} leads
          </Badge>
          {totalPipelineValue > 0 && (
            <Badge variant="positive" fillStyle="subtle" size="S">
              {formatMoney(totalPipelineValue, currency)} pipeline
            </Badge>
          )}
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          {viewMode === 'list' && (
            <SegmentedControl
              aria-label="Filter leads by status"
              size="S"
              selectedKey={filter}
              onSelectionChange={(k) => setFilter(String(k))}
            >
              <SegmentedControlItem id="all">All</SegmentedControlItem>
              <SegmentedControlItem id="new">New</SegmentedControlItem>
              <SegmentedControlItem id="contacted">Contacted</SegmentedControlItem>
              <SegmentedControlItem id="qualified">Qualified</SegmentedControlItem>
              <SegmentedControlItem id="won">Won</SegmentedControlItem>
            </SegmentedControl>
          )}

          <SegmentedControl
            aria-label="Lead view mode"
            size="S"
            selectedKey={viewMode}
            onSelectionChange={(k) => handleSetViewMode(String(k))}
          >
            <SegmentedControlItem id="kanban">
              <ViewGrid />
              <Text>Kanban</Text>
            </SegmentedControlItem>
            <SegmentedControlItem id="list">
              <ViewList />
              <Text>List</Text>
            </SegmentedControlItem>
          </SegmentedControl>

          <ActionButton size="S" onPress={onOpenServiceSettings}>
            <Settings />
            <Text>Products &amp; Services ({services.length})</Text>
          </ActionButton>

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
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={leads.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(leads.map((l) => l.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'leads-export.csv',
              [
                { header: 'Name', accessor: 'name' },
                { header: 'Contact', accessor: 'contact' },
                { header: 'Value', accessor: (l) => Number(l.value) || 0 },
                { header: 'Service', accessor: 'serviceName' },
                { header: 'Status', accessor: 'status' }
              ],
              selectedLeads
            );
            showToast(`Exported ${selectedLeads.length} leads as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('leads-export.json', selectedLeads);
            showToast(`Exported ${selectedLeads.length} leads as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.leads = draft.leads.filter((l) => !selectedIds.includes(l.id));
            });
            showToast(`Deleted ${selectedIds.length} leads.`);
            setSelectedIds([]);
          }}
          extraActions={
            <Picker
              aria-label="Move selected leads to stage"
              placeholder="Move Stage..."
              size="S"
              isDisabled={selectedIds.length === 0}
              onSelectionChange={async (k) => {
                const targetStage = String(k);
                await onUpdateState((draft) => {
                  for (const l of draft.leads) {
                    if (selectedIds.includes(l.id)) l.status = targetStage;
                  }
                });
                showToast(`Moved ${selectedIds.length} leads to ${targetStage}!`, 'positive');
              }}
              styles={style({ width: 140 })}
            >
              {LEAD_STAGES.map((s) => (
                <PickerItem key={s.id} id={s.id}>
                  Move → {s.label}
                </PickerItem>
              ))}
            </Picker>
          }
        />
      )}

      <form onSubmit={handleAddLead} className={style({ display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' })}>
        <TextField
          aria-label="Lead or company name"
          placeholder="Lead / Client name..."
          value={name}
          onChange={setName}
          styles={style({ flexGrow: 1, minWidth: { default: 0, sm: 160 } })}
        />
        <TextField
          aria-label="Lead email or phone"
          placeholder="Email or phone..."
          value={contact}
          onChange={setContact}
          styles={style({ flexGrow: 1, minWidth: { default: 0, sm: 160 } })}
        />
        <TextField
          aria-label="Lead value"
          placeholder={`Value (${currency}, optional)`}
          value={valueInput}
          onChange={setValueInput}
          styles={style({ width: { default: 'full', sm: 150 } })}
        />
        <Picker
          aria-label="Interested product or service"
          selectedKey={serviceId}
          onSelectionChange={(k) => setServiceId(String(k))}
          styles={style({ width: { default: 'full', sm: 180 } })}
        >
          <PickerItem id="none">General Inquiry</PickerItem>
          {services.map((s) => (
            <PickerItem key={s.id} id={s.id}>
              {s.price ? `${s.name} (${formatMoney(s.price, currency)})` : s.name}
            </PickerItem>
          ))}
        </Picker>
        <Button type="submit" variant="accent">
          <Add />
          <Text>Add Lead</Text>
        </Button>
      </form>

      {viewMode === 'kanban' ? (
        <div
          aria-label="Lead kanban board"
          className={`kanban-scroll ${style({
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(220px, 1fr))',
            gap: 12,
            flexGrow: 1,
            minHeight: 0,
            overflowX: 'auto'
          })}`}
        >
          {LEAD_STAGES.map((col) => {
            const colLeads = leads.filter((l) => (l.status || 'new') === col.id);
            const colValue = colLeads.reduce((sum, l) => sum + parseMoneyValue(l.value), 0);
            const isOver = dragOverStage === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                  if (dragOverStage !== col.id) setDragOverStage(col.id);
                }}
                onDragLeave={() => setDragOverStage((cur) => (cur === col.id ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  setDraggingId(null);
                  const id = e.dataTransfer.getData('text/plain');
                  if (id) handleMoveStage(id, col.id);
                }}
                className={style({
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 12,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1',
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: 'gray-200',
                  minHeight: 0
                })}
                style={
                  isOver
                    ? { borderColor: '#3b63fb', boxShadow: 'inset 0 0 0 1px #3b63fb' }
                    : undefined
                }
              >
                <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                    <StatusLight variant={col.variant} />
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{col.label}</Text>
                  </div>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                    {colValue > 0 && (
                      <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>
                        {formatMoney(colValue, currency)}
                      </Text>
                    )}
                    <Badge variant="neutral" fillStyle="subtle" size="S">
                      {colLeads.length}
                    </Badge>
                  </div>
                </div>

                <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
                  {colLeads.length === 0 ? (
                    <div className={style({ padding: 12, borderRadius: 'lg', textAlign: 'center' })}>
                      <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>Drop or move leads here</Text>
                    </div>
                  ) : (
                    colLeads.map((lead) => {
                      const commentCount = lead.comments?.length || 0;
                      const isDragging = draggingId === lead.id;
                      return (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggingId(lead.id);
                            attachCleanDragPreview(e, lead, currency);
                          }}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverStage(null);
                          }}
                          className={style({
                            padding: 12,
                            borderRadius: 'lg',
                            backgroundColor: 'layer-2',
                            borderWidth: 1,
                            borderStyle: 'solid',
                            borderColor: 'gray-200',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            cursor: 'grab'
                          })}
                          style={isDragging ? { opacity: 0.45 } : undefined}
                        >
                          <div className={style({ display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: 4 })}>
                            {selectMode && (
                              <Checkbox
                                aria-label={`Select ${lead.name}`}
                                isSelected={selectedIds.includes(lead.id)}
                                onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, lead.id))}
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenLeadDetail?.(lead.id)}
                              style={{
                                all: 'unset',
                                cursor: 'pointer',
                                flex: 1,
                                minWidth: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 2
                              }}
                            >
                              <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>
                                {lead.name}
                              </Text>
                              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
                                {lead.contact || 'Click to view or add comments'}
                              </Text>
                            </button>
                            <div className={style({ display: 'flex', gap: 2 })}>
                              <ActionButton
                                isQuiet
                                size="S"
                                aria-label={`Comments on ${lead.name}`}
                                onPress={() => onOpenLeadDetail?.(lead.id)}
                              >
                                <CommentIcon />
                                {commentCount > 0 && <Text>{String(commentCount)}</Text>}
                              </ActionButton>
                              {lead.contact && (
                                <ActionButton
                                  isQuiet
                                  size="S"
                                  aria-label={`Copy ${lead.name} contact`}
                                  onPress={() => {
                                    navigator.clipboard?.writeText(lead.contact);
                                    showToast('Copied lead contact!', 'positive');
                                  }}
                                >
                                  <Copy />
                                </ActionButton>
                              )}
                              <ActionButton
                                isQuiet
                                size="S"
                                aria-label={`Delete ${lead.name}`}
                                onPress={() => handleDeleteLead(lead.id)}
                              >
                                <Delete />
                              </ActionButton>
                            </div>
                          </div>

                          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                            <div className={style({ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' })}>
                              {Number(lead.value) > 0 && (
                                <Badge variant="positive" fillStyle="subtle" size="S">
                                  {formatMoney(lead.value, currency)}
                                </Badge>
                              )}
                              {lead.serviceName && (
                                <Badge variant="neutral" fillStyle="subtle" size="S">
                                  {lead.serviceName}
                                </Badge>
                              )}
                            </div>
                            <Picker
                              aria-label={`Move ${lead.name} stage`}
                              size="S"
                              selectedKey={lead.status || 'new'}
                              onSelectionChange={(k) => handleMoveStage(lead.id, String(k))}
                              styles={style({ width: 108 })}
                            >
                              {LEAD_STAGES.map((s) => (
                                <PickerItem key={s.id} id={s.id}>
                                  {s.label}
                                </PickerItem>
                              ))}
                            </Picker>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className={style({
            padding: 16,
            borderRadius: 'lg',
            backgroundColor: 'layer-1',
            textAlign: 'center',
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          })}
        >
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            {leads.length === 0
              ? 'No leads yet. Add a prospect above and configure your Products & Services in Settings.'
              : 'No leads in this stage yet.'}
          </Text>
        </div>
      ) : (
        <div
          aria-label="Lead list view"
          className={style({
            display: 'grid',
            gridTemplateColumns: '[repeat(auto-fill, minmax(min(100%, 280px), 1fr))]',
            gap: 8,
            flexGrow: 1,
            minHeight: 0,
            overflowY: 'auto',
            alignContent: 'start'
          })}
        >
          {filtered.map((lead) => {
            const meta = STAGE_META[lead.status] || LEAD_STAGES[0];
            const commentCount = lead.comments?.length || 0;
            return (
              <div
                key={lead.id}
                className={style({
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingX: 12,
                  paddingY: 8,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1',
                  minWidth: 0
                })}
              >
                {selectMode && (
                  <Checkbox
                    aria-label={`Select ${lead.name}`}
                    isSelected={selectedIds.includes(lead.id)}
                    onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, lead.id))}
                  />
                )}
                <button
                  type="button"
                  onClick={() => onOpenLeadDetail?.(lead.id)}
                  style={{
                    all: 'unset',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    minWidth: 0,
                    flex: 1
                  }}
                >
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flexWrap: 'wrap' })}>
                    <StatusLight variant={meta.variant} />
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{lead.name}</Text>
                    {Number(lead.value) > 0 && (
                      <Badge variant="positive" fillStyle="subtle" size="S">
                        {formatMoney(lead.value, currency)}
                      </Badge>
                    )}
                    {lead.serviceName && (
                      <Badge variant="neutral" fillStyle="subtle" size="S">
                        {lead.serviceName}
                      </Badge>
                    )}
                  </div>
                  <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
                    {lead.contact || 'Click to open comments & details'}
                  </Text>
                </button>

                <div className={style({ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 })}>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label={`Comments on ${lead.name}`}
                    onPress={() => onOpenLeadDetail?.(lead.id)}
                  >
                    <CommentIcon />
                    {commentCount > 0 && <Text>{String(commentCount)}</Text>}
                  </ActionButton>
                  <Picker
                    aria-label={`Stage for ${lead.name}`}
                    size="S"
                    selectedKey={lead.status || 'new'}
                    onSelectionChange={(k) => handleMoveStage(lead.id, String(k))}
                    styles={style({ width: 112 })}
                  >
                    {LEAD_STAGES.map((s) => (
                      <PickerItem key={s.id} id={s.id}>
                        {s.label}
                      </PickerItem>
                    ))}
                  </Picker>
                  {lead.contact && (
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Copy ${lead.name} contact`}
                      onPress={() => {
                        navigator.clipboard?.writeText(lead.contact);
                        showToast('Copied lead contact!', 'positive');
                      }}
                    >
                      <Copy />
                    </ActionButton>
                  )}
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label={`Delete ${lead.name}`}
                    onPress={() => handleDeleteLead(lead.id)}
                  >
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
