import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Divider,
  Picker,
  PickerItem,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  TextArea,
  TextField
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import Delete from '@react-spectrum/s2/icons/Delete';
import Key from '@react-spectrum/s2/icons/Key';
import Lock from '@react-spectrum/s2/icons/Lock';
import Visibility from '@react-spectrum/s2/icons/Visibility';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { makeId } from '../utils/storage.js';
import {
  changeVaultPin,
  encryptVaultEntriesWithPin,
  setupVaultWithPin,
  unlockVaultWithPin
} from '../utils/vaultCrypto.js';

const VAULT_CATEGORIES = [
  { id: 'website', label: 'Website Credentials' },
  { id: 'hosting', label: 'Hosting & Server' },
  { id: 'api', label: 'API Keys & Tokens' },
  { id: 'client', label: 'Client Access Info' }
];

const CAT_BADGE = {
  website: 'Website',
  hosting: 'Hosting',
  api: 'API Key',
  client: 'Client Access'
};

/**
 * Zero-knowledge PIN-encrypted Password & Credential Vault.
 * Plaintext entries remain solely in React state while unlocked and are encrypted via PBKDF2 + AES-GCM-256 before persistence.
 */
export function VaultWidget({ state, onUpdateState, showToast }) {
  const vault = state.vault || { isSetup: false };
  const clients = state.clients || [];
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [activePin, setActivePin] = useState('');
  const [entries, setEntries] = useState(null); // null => locked
  const [busy, setBusy] = useState(false);

  const [filterCat, setFilterCat] = useState('all');
  const [search, setSearch] = useState('');
  const [revealedIds, setRevealedIds] = useState({});

  // New credential entry state
  const [cat, setCat] = useState('website');
  const [label, setLabel] = useState('');
  const [urlOrHost, setUrlOrHost] = useState('');
  const [username, setUsername] = useState('');
  const [secret, setSecret] = useState('');
  const [clientId, setClientId] = useState('none');
  const [notes, setNotes] = useState('');

  // Change PIN inline panel
  const [changingPin, setChangingPin] = useState(false);
  const [newPin, setNewPin] = useState('');

  const isUnlocked = Array.isArray(entries) && Boolean(activePin);

  const handleSetupPin = async (e) => {
    e.preventDefault();
    if (pinInput.trim().length < 4) return showToast('Use at least 4 characters for your PIN.', 'negative');
    if (pinInput.trim() !== confirmPinInput.trim()) return showToast('PINs do not match.', 'negative');
    setBusy(true);
    try {
      const nextVault = await setupVaultWithPin(pinInput, []);
      await onUpdateState((draft) => {
        draft.vault = nextVault;
      });
      setActivePin(pinInput.trim());
      setEntries([]);
      setPinInput('');
      setConfirmPinInput('');
      showToast('Encrypted Vault initialized and unlocked!', 'positive');
    } catch (err) {
      showToast(err.message || 'Failed setting up PIN.', 'negative');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setBusy(true);
    try {
      const decrypted = await unlockVaultWithPin(vault, pinInput);
      setActivePin(pinInput.trim());
      setEntries(decrypted);
      setPinInput('');
      showToast('Vault unlocked!', 'positive');
    } catch (err) {
      showToast(err.message || 'Incorrect PIN.', 'negative');
    } finally {
      setBusy(false);
    }
  };

  const handleLock = () => {
    setActivePin('');
    setEntries(null);
    setRevealedIds({});
    setChangingPin(false);
    setNewPin('');
    showToast('Vault locked. Stored data remains encrypted.');
  };

  const persistEntries = async (nextEntries) => {
    const encryptedVault = await encryptVaultEntriesWithPin(vault, activePin, nextEntries);
    await onUpdateState((draft) => {
      draft.vault = encryptedVault;
    });
    setEntries(nextEntries);
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!label.trim() || !secret.trim()) {
      return showToast('Provide a label and secret / API key.', 'negative');
    }
    const client = clients.find((c) => c.id === clientId);
    const next = [
      {
        id: makeId('crd'),
        category: cat,
        label: label.trim(),
        urlOrHost: urlOrHost.trim(),
        username: username.trim(),
        secret: secret.trim(),
        clientName: client?.name || '',
        notes: notes.trim(),
        updatedAt: Date.now()
      },
      ...(entries || [])
    ];
    await persistEntries(next);
    setLabel('');
    setUrlOrHost('');
    setUsername('');
    setSecret('');
    setNotes('');
    setClientId('none');
    showToast('Credential encrypted & stored!', 'positive');
  };

  const handleChangePin = async (e) => {
    e.preventDefault();
    if (newPin.trim().length < 4) return showToast('New PIN must be at least 4 characters.', 'negative');
    setBusy(true);
    try {
      const nextVault = await changeVaultPin(vault, activePin, newPin);
      await onUpdateState((draft) => {
        draft.vault = nextVault;
      });
      setActivePin(newPin.trim());
      setNewPin('');
      setChangingPin(false);
      showToast('Vault PIN updated and re-encrypted!', 'positive');
    } catch (err) {
      showToast(err.message || 'Failed updating PIN.', 'negative');
    } finally {
      setBusy(false);
    }
  };

  const visibleEntries = useMemo(() => {
    if (!entries) return [];
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (filterCat !== 'all' && item.category !== filterCat) return false;
      if (!q) return true;
      return `${item.label} ${item.urlOrHost} ${item.username} ${item.clientName} ${item.notes}`.toLowerCase().includes(q);
    });
  }, [entries, filterCat, search]);

  return (
    <article
      aria-label="Password and credential vault"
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
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <Key />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Credential Vault</Text>
          <Badge variant={isUnlocked ? 'positive' : 'notice'} fillStyle="subtle" size="S">
            {isUnlocked ? 'Unlocked in Memory' : vault.isSetup ? 'Locked · AES-GCM-256' : 'Not Configured'}
          </Badge>
        </div>

        {isUnlocked && (
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
            <ActionButton size="S" onPress={() => setChangingPin((v) => !v)}>
              Change PIN
            </ActionButton>
            <Button variant="secondary" size="S" onPress={handleLock}>
              <Lock />
              <Text>Lock Vault</Text>
            </Button>
          </div>
        )}
      </div>

      {!isUnlocked ? (
        <div
          className={style({
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          })}
        >
          <form
            onSubmit={vault.isSetup ? handleUnlock : handleSetupPin}
            className={style({
              width: 'full',
              maxWidth: '[420px]',
              padding: 24,
              borderRadius: 'xl',
              backgroundColor: 'layer-1',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'gray-200',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            })}
          >
            <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
              <Lock />
              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                {vault.isSetup ? 'Enter Vault PIN to Decrypt' : 'Create Vault Master PIN'}
              </Text>
            </div>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              {vault.isSetup
                ? 'Credentials are stored locally as AES-GCM-256 ciphertext derived from your PIN via PBKDF2-SHA256. Without the PIN, stored payloads are unreadable.'
                : 'Protect website logins, server/hosting access, API keys, and client credentials. Your PIN is never written to storage.'}
            </Text>

            <TextField
              label={vault.isSetup ? 'Vault PIN' : 'Master PIN (min 4 characters)'}
              type="password"
              value={pinInput}
              onChange={setPinInput}
              placeholder="••••"
              autoComplete="off"
            />
            {!vault.isSetup && (
              <TextField
                label="Confirm Master PIN"
                type="password"
                value={confirmPinInput}
                onChange={setConfirmPinInput}
                placeholder="••••"
                autoComplete="off"
              />
            )}

            <Button type="submit" variant="accent" isDisabled={busy}>
              {vault.isSetup ? 'Unlock Vault' : 'Initialize Encrypted Vault'}
            </Button>
          </form>
        </div>
      ) : (
        <>
          {changingPin && (
            <form
              onSubmit={handleChangePin}
              className={style({
                padding: 12,
                borderRadius: 'lg',
                backgroundColor: 'layer-1',
                display: 'flex',
                alignItems: 'end',
                gap: 8,
                flexWrap: 'wrap'
              })}
            >
              <TextField
                label="New Vault PIN"
                type="password"
                value={newPin}
                onChange={setNewPin}
                placeholder="Min 4 chars"
              />
              <Button type="submit" variant="accent" size="S" isDisabled={busy}>
                Re-Encrypt with New PIN
              </Button>
            </form>
          )}

          {/* Add Credential Form */}
          <form
            onSubmit={handleAddEntry}
            className={style({
              padding: 16,
              borderRadius: 'lg',
              backgroundColor: 'layer-1',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            })}
          >
            <div className={style({ display: 'grid', gridTemplateColumns: '[repeat(auto-fit, minmax(min(100%, 170px), 1fr))]', gap: 8, alignItems: 'end' })}>
              <Picker label="Category" selectedKey={cat} onSelectionChange={(k) => setCat(String(k))}>
                {VAULT_CATEGORIES.map((c) => (
                  <PickerItem key={c.id} id={c.id}>
                    {c.label}
                  </PickerItem>
                ))}
              </Picker>
              <TextField label="Label / Title" placeholder="AWS Production, cPanel, Stripe..." value={label} onChange={setLabel} />
              <TextField label="URL / Host / Endpoint" placeholder="https://console.aws.amazon.com" value={urlOrHost} onChange={setUrlOrHost} />
              <TextField label="Username / Key ID" placeholder="admin@company.com" value={username} onChange={setUsername} />
              <TextField label="Password / Secret / API Key" type="password" placeholder="Secret value..." value={secret} onChange={setSecret} />
              {clients.length > 0 && (
                <Picker label="Client (Optional)" selectedKey={clientId} onSelectionChange={(k) => setClientId(String(k))}>
                  <PickerItem id="none">Personal / Studio</PickerItem>
                  {clients.map((c) => (
                    <PickerItem key={c.id} id={c.id}>
                      {c.name}
                    </PickerItem>
                  ))}
                </Picker>
              )}
            </div>
            <div className={style({ display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' })}>
              <TextArea label="Notes (Optional)" placeholder="SSH port, 2FA backup instructions..." value={notes} onChange={setNotes} styles={style({ flexGrow: 1 })} />
              <Button type="submit" variant="accent">
                <Add />
                <Text>Save Encrypted</Text>
              </Button>
            </div>
          </form>

          {/* Filter & Search Bar */}
          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
            <SegmentedControl
              aria-label="Filter vault entries"
              size="S"
              selectedKey={filterCat}
              onSelectionChange={(k) => setFilterCat(String(k))}
            >
              <SegmentedControlItem id="all">All ({entries.length})</SegmentedControlItem>
              <SegmentedControlItem id="website">Websites</SegmentedControlItem>
              <SegmentedControlItem id="hosting">Hosting</SegmentedControlItem>
              <SegmentedControlItem id="api">API Keys</SegmentedControlItem>
              <SegmentedControlItem id="client">Client Access</SegmentedControlItem>
            </SegmentedControl>

            <TextField
              aria-label="Search vault entries"
              placeholder="Search vault..."
              value={search}
              onChange={setSearch}
              styles={style({ width: { default: 'full', sm: 220 } })}
            />
          </div>

          {visibleEntries.length === 0 ? (
            <div className={style({ padding: 24, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                {entries.length === 0 ? 'Vault is unlocked and empty. Add your first credential above.' : 'No matching entries found.'}
              </Text>
            </div>
          ) : (
            <div className={style({ display: 'grid', gridTemplateColumns: '[repeat(auto-fill, minmax(min(100%, 310px), 1fr))]', gap: 12 })}>
              {visibleEntries.map((item) => {
                const isShown = Boolean(revealedIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className={style({
                      padding: 16,
                      borderRadius: 'lg',
                      backgroundColor: 'layer-1',
                      borderWidth: 1,
                      borderStyle: 'solid',
                      borderColor: 'gray-200',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    })}
                  >
                    <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{item.label}</Text>
                        <Badge variant="neutral" fillStyle="subtle" size="S">
                          {CAT_BADGE[item.category] || item.category}
                        </Badge>
                      </div>
                      <ActionButton
                        isQuiet
                        size="S"
                        aria-label={`Delete ${item.label}`}
                        onPress={() =>
                          requestDelete({
                            title: `Delete "${item.label}"?`,
                            message: 'This encrypted credential will be permanently removed from the Vault.',
                            confirmLabel: 'Delete Credential',
                            onConfirm: async () => {
                              const next = entries.filter((x) => x.id !== item.id);
                              await persistEntries(next);
                              showToast('Credential removed.');
                            }
                          })
                        }
                      >
                        <Delete />
                      </ActionButton>
                    </div>

                    {item.clientName && (
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>Client: {item.clientName}</Text>
                    )}
                    {item.urlOrHost && (
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>{item.urlOrHost}</Text>
                    )}
                    {item.username && (
                      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                        <Text styles={style({ font: 'body-xs', truncate: true })}>User: {item.username}</Text>
                        <ActionButton
                          isQuiet
                          size="S"
                          aria-label={`Copy username for ${item.label}`}
                          onPress={() => {
                            navigator.clipboard?.writeText(item.username);
                            showToast('Username copied!', 'positive');
                          }}
                        >
                          <Copy />
                        </ActionButton>
                      </div>
                    )}

                    <Divider size="S" />

                    <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                      <Text styles={style({ font: 'code-xs', truncate: true })}>
                        {isShown ? item.secret : '••••••••••••'}
                      </Text>
                      <div className={style({ display: 'flex', gap: 4 })}>
                        <ActionButton
                          isQuiet
                          size="S"
                          aria-label={isShown ? `Hide secret for ${item.label}` : `Reveal secret for ${item.label}`}
                          onPress={() => setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                        >
                          <Visibility />
                        </ActionButton>
                        <ActionButton
                          size="S"
                          aria-label={`Copy secret for ${item.label}`}
                          onPress={() => {
                            navigator.clipboard?.writeText(item.secret);
                            showToast('Secret copied to clipboard!', 'positive');
                          }}
                        >
                          <Copy />
                          <Text>Copy</Text>
                        </ActionButton>
                      </div>
                    </div>

                    {item.notes && (
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>{item.notes}</Text>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
      {confirmDialog}
    </article>
  );
}
