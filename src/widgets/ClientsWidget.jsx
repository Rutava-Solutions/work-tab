import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Footer,
  Heading,
  Picker,
  PickerItem,
  Text,
  TextArea,
  TextField,
  ToggleButton
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Add,
  Comment as CommentIcon,
  Copy,
  Delete,
  File as FileIcon,
  ListMultiSelect,
  People,
  Send
} from '../ui/icons.jsx';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { calculateDocTotals } from '../utils/billing.js';
import { formatMoney } from '../utils/currency.js';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

const COMM_CHANNELS = [
  { id: 'email', label: 'Email' },
  { id: 'call', label: 'Phone Call' },
  { id: 'meeting', label: 'Meeting' },
  { id: 'chat', label: 'Chat / WhatsApp' },
  { id: 'note', label: 'Internal Note' }
];

const CHANNEL_LABEL = Object.fromEntries(COMM_CHANNELS.map((c) => [c.id, c.label]));

export function ClientsWidget({ state, onUpdateState, onCreateDocForClient, showToast }) {
  const clients = state.clients || [];
  const invoices = state.invoices || [];
  const currency = state.settings?.currency || 'USD';

  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [addClientOpen, setAddClientOpen] = useState(false);
  const [activeClientId, setActiveClientId] = useState(null);
  const { confirmDialog, requestDelete } = useConfirmDelete();

  // Communication Log modal state
  const [commChannel, setCommChannel] = useState('email');
  const [commSummary, setCommSummary] = useState('');

  const billedByClient = useMemo(() => {
    const map = {};
    for (const inv of invoices) {
      const key = inv.clientId || (inv.clientName || '').toLowerCase();
      if (!key) continue;
      map[key] = (map[key] || 0) + calculateDocTotals(inv).total;
    }
    return map;
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      `${c.name} ${c.company} ${c.email} ${c.phone}`.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const activeClient = clients.find((c) => c.id === activeClientId) || null;
  const selectedClients = clients.filter((c) => selectedIds.includes(c.id));

  const handleAddClient = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return showToast('Enter a client name first.', 'negative');
    await onUpdateState((draft) => {
      draft.clients = draft.clients || [];
      draft.clients.unshift({
        id: makeId('cli'),
        name: trimmed,
        company: company.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: '',
        communications: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });
    setName('');
    setCompany('');
    setEmail('');
    setPhone('');
    setAddress('');
    setAddClientOpen(false);
    showToast('Client added!', 'positive');
  };

  const handleAddCommunication = async (e) => {
    e.preventDefault();
    if (!activeClient) return;
    const summary = commSummary.trim();
    if (!summary) return;
    await onUpdateState((draft) => {
      const target = (draft.clients || []).find((c) => c.id === activeClient.id);
      if (!target) return;
      target.communications = target.communications || [];
      target.communications.unshift({
        id: makeId('comm'),
        channel: commChannel,
        summary,
        createdAt: Date.now()
      });
      target.updatedAt = Date.now();
    });
    setCommSummary('');
    showToast('Communication logged!', 'positive');
  };

  return (
    <article
      aria-label="Client management"
      className={style({
        gridColumnEnd: 'span 12',
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: { default: 16, sm: 20 },
        minHeight: '[540px]',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      })}
    >
      <div className="wt-section-sticky-header">
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <People />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Clients</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {clients.length}
          </Badge>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <TextField
            aria-label="Search clients"
            placeholder="Search clients..."
            value={search}
            onChange={setSearch}
            styles={style({ width: { default: 160, sm: 200 } })}
          />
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
          <Button variant="accent" size="S" onPress={() => setAddClientOpen(true)}>
            <Add />
            <Text>New Client</Text>
          </Button>
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={filtered.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(filtered.map((c) => c.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'clients-export.csv',
              [
                { header: 'Name', accessor: 'name' },
                { header: 'Company', accessor: 'company' },
                { header: 'Email', accessor: 'email' },
                { header: 'Phone', accessor: 'phone' },
                { header: 'Address', accessor: 'address' },
                { header: 'Logs', accessor: (c) => (c.communications || []).length }
              ],
              selectedClients
            );
            showToast(`Exported ${selectedClients.length} clients as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('clients-export.json', selectedClients);
            showToast(`Exported ${selectedClients.length} clients as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.clients = (draft.clients || []).filter((c) => !selectedIds.includes(c.id));
            });
            showToast(`Deleted ${selectedIds.length} clients.`);
            setSelectedIds([]);
          }}
        />
      )}

      {filtered.length === 0 ? (
        <div className={`wt-subcard ${style({ padding: 24, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center', flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 })}`}>
          <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>No clients yet</Text>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Add clients or promote leads into clients to track communication logs and auto-fill invoices.
          </Text>
          <Button variant="accent" size="M" onPress={() => setAddClientOpen(true)}>
            <Add />
            <Text>Add Client</Text>
          </Button>
        </div>
      ) : (
        <div
          aria-label="Clients grid"
          className={style({
            display: 'grid',
            gridTemplateColumns: '[repeat(auto-fill, minmax(min(100%, 310px), 1fr))]',
            gap: 12,
            alignContent: 'start'
          })}
        >
          {filtered.map((client) => {
            const billed = billedByClient[client.id] || billedByClient[(client.name || '').toLowerCase()] || 0;
            const logCount = (client.communications || []).length;
            const lastLog = client.communications?.[0];
            return (
              <div
                key={client.id}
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
                        aria-label={`Select ${client.name}`}
                        isSelected={selectedIds.includes(client.id)}
                        onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, client.id))}
                      />
                    )}
                    <div className={style({ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 })}>
                      <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{client.name}</Text>
                      {client.company && (
                        <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
                          {client.company}
                        </Text>
                      )}
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
                        {[client.email, client.phone].filter(Boolean).join(' · ') || 'No contact details'}
                      </Text>
                    </div>
                  </div>

                  {billed > 0 && (
                    <Badge variant="positive" fillStyle="subtle" size="S">
                      {formatMoney(billed, currency)}
                    </Badge>
                  )}
                </div>

                {lastLog && (
                  <div className={style({ padding: 8, borderRadius: 'default', backgroundColor: 'layer-2', display: 'flex', flexDirection: 'column', gap: 2 })}>
                    <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>
                      Last {CHANNEL_LABEL[lastLog.channel] || 'Log'} · {new Date(lastLog.createdAt).toLocaleDateString()}
                    </Text>
                    <Text styles={style({ font: 'body-xs', truncate: true })}>{lastLog.summary}</Text>
                  </div>
                )}

                <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                    <ActionButton size="S" onPress={() => setActiveClientId(client.id)}>
                      <CommentIcon />
                      <Text>Logs ({logCount})</Text>
                    </ActionButton>
                    <ActionButton size="S" onPress={() => onCreateDocForClient?.(client, 'invoice')}>
                      <FileIcon />
                      <Text>Invoice</Text>
                    </ActionButton>
                  </div>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label={`Delete ${client.name}`}
                    onPress={() =>
                      requestDelete({
                        title: `Delete client "${client.name}"?`,
                        message: 'This will remove the client and all saved communication logs.',
                        confirmLabel: 'Delete Client',
                        onConfirm: async () => {
                          await onUpdateState((draft) => {
                            draft.clients = (draft.clients || []).filter((c) => c.id !== client.id);
                          });
                          showToast(`Removed ${client.name}.`);
                        }
                      })
                    }
                  >
                    <Delete />
                  </ActionButton>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Client Dialog */}
      <DialogContainer onDismiss={() => setAddClientOpen(false)}>
        {addClientOpen && (
          <Dialog size="M" isDismissible>
            <Heading>New Client</Heading>
            <Content>
              <form
                id="add-client-form"
                onSubmit={handleAddClient}
                className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}
              >
                <div className={style({ display: 'grid', gridTemplateColumns: { default: 'minmax(0, 1fr)', sm: '[repeat(2, minmax(0, 1fr))]' }, gap: 12 })}>
                  <TextField label="Client Name" placeholder="Jane Doe" value={name} onChange={setName} isRequired autoFocus />
                  <TextField label="Company" placeholder="Acme Co" value={company} onChange={setCompany} />
                  <TextField label="Email" type="email" placeholder="jane@acme.co" value={email} onChange={setEmail} />
                  <TextField label="Phone" type="tel" placeholder="+1 555 0100" value={phone} onChange={setPhone} />
                </div>
                <TextField label="Address" placeholder="City, Country" value={address} onChange={setAddress} />
              </form>
            </Content>
            <Footer>
              <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
                <Button variant="secondary" onPress={() => setAddClientOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" form="add-client-form" variant="accent">
                  <Add />
                  <Text>Add Client</Text>
                </Button>
              </div>
            </Footer>
          </Dialog>
        )}
      </DialogContainer>

      {/* Client Detail & Communication Log Dialog */}
      <DialogContainer onDismiss={() => setActiveClientId(null)}>
        {activeClient && (
          <Dialog size="M" isDismissible>
            <Heading>{activeClient.name} · Communication Log</Heading>
            <Content>
              <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                <div className={style({ padding: 12, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 2 })}>
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                      {activeClient.company || activeClient.name}
                    </Text>
                    <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                      {[activeClient.email, activeClient.phone, activeClient.address].filter(Boolean).join(' · ') || 'No contact metadata'}
                    </Text>
                  </div>
                  <div className={style({ display: 'flex', gap: 8 })}>
                    {activeClient.email && (
                      <ActionButton
                        size="S"
                        onPress={() => {
                          navigator.clipboard?.writeText(activeClient.email);
                          showToast('Client email copied!', 'positive');
                        }}
                      >
                        <Copy />
                        <Text>Copy Email</Text>
                      </ActionButton>
                    )}
                    <Button
                      variant="accent"
                      size="S"
                      onPress={() => {
                        setActiveClientId(null);
                        onCreateDocForClient?.(activeClient, 'invoice');
                      }}
                    >
                      New Invoice
                    </Button>
                  </div>
                </div>

                <form onSubmit={handleAddCommunication} className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                  <div className={style({ display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' })}>
                    <Picker
                      label="Channel"
                      selectedKey={commChannel}
                      onSelectionChange={(k) => setCommChannel(String(k))}
                      styles={style({ width: 160 })}
                    >
                      {COMM_CHANNELS.map((c) => (
                        <PickerItem key={c.id} id={c.id}>
                          {c.label}
                        </PickerItem>
                      ))}
                    </Picker>
                    <TextArea
                      label="Communication Notes"
                      placeholder="Call outcome, feedback received, agreed next step..."
                      value={commSummary}
                      onChange={setCommSummary}
                      styles={style({ flexGrow: 1, minWidth: { default: '[220px]', sm: '[280px]' } })}
                    />
                  </div>
                  <div className={style({ display: 'flex', justifyContent: 'end' })}>
                    <Button type="submit" variant="accent" size="S">
                      <Send />
                      <Text>Log Interaction</Text>
                    </Button>
                  </div>
                </form>

                <Divider size="S" />

                <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '[240px]', overflowY: 'auto' })}>
                  {(activeClient.communications || []).length === 0 ? (
                    <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                      No communication history yet.
                    </Text>
                  ) : (
                    activeClient.communications.map((log) => (
                      <div
                        key={log.id}
                        className={style({
                          padding: 12,
                          borderRadius: 'lg',
                          backgroundColor: 'layer-1',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4
                        })}
                      >
                        <div className={style({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 })}>
                          <Badge variant="informative" fillStyle="subtle" size="S">
                            {CHANNEL_LABEL[log.channel] || log.channel}
                          </Badge>
                          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                            <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>
                              {new Date(log.createdAt).toLocaleString()}
                            </Text>
                            <ActionButton
                              isQuiet
                              size="S"
                              aria-label="Delete log"
                              onPress={() =>
                                requestDelete({
                                  title: 'Delete communication log?',
                                  message: 'This interaction note will be permanently removed.',
                                  confirmLabel: 'Delete Log',
                                  onConfirm: () =>
                                    onUpdateState((draft) => {
                                      const target = (draft.clients || []).find((c) => c.id === activeClient.id);
                                      if (target) {
                                        target.communications = (target.communications || []).filter((x) => x.id !== log.id);
                                      }
                                    })
                                })
                              }
                            >
                              <Delete />
                            </ActionButton>
                          </div>
                        </div>
                        <Text styles={style({ font: 'body-sm' })}>{log.summary}</Text>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Content>
            <Footer>
              <Button variant="secondary" onPress={() => setActiveClientId(null)}>
                Done
              </Button>
            </Footer>
          </Dialog>
        )}
      </DialogContainer>
      {confirmDialog}
    </article>
  );
}
