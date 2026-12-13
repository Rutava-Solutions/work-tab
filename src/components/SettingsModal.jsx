import React, { useEffect, useState } from 'react';
import {
  ActionButton,
  Avatar as S2Avatar,
  Badge,
  Button,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  FileTrigger,
  Footer,
  Heading,
  Picker,
  PickerItem,
  Radio,
  RadioGroup,
  Switch,
  Text,
  TextField,
  ToggleButton
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Add,
  Briefcase,
  Camera,
  CheckmarkCircle,
  Cloud,
  CloudStateDisconnected,
  CloudStateError,
  CloudStateOnline,
  Contrast,
  Copy,
  DataSettings,
  Delete,
  Download,
  Link as LinkIcon,
  Percentage,
  Refresh,
  Tag,
  Upload,
  UploadToCloud,
  User,
  UserAvatar,
  UserLock
} from '../ui/icons.jsx';
import { CURRENCIES, formatMoney } from '../utils/currency.js';
import { connectGoogleDrive, disconnectGoogleDrive, isDriveSyncRuntimeAvailable, syncWithGoogleDrive } from '../utils/googleDriveSync.js';
import { PRESET_AVATARS } from '../utils/image.js';
import {
  PERMISSION_DEFINITIONS,
  getPermissionsStatus,
  removeOptionalPermission,
  requestOptionalPermission
} from '../utils/permissions.js';
import { makeId } from '../utils/storage.js';
import { useConfirmDelete } from './ConfirmDeleteDialog.jsx';
import { PRIVACY_POLICY_URL } from './PrivacyPolicyPage.jsx';
import { TERMS_OF_SERVICE_URL } from './TermsOfServicePage.jsx';
import { THEME_MODES, UI_THEMES, normalizeUiTheme } from '../utils/theme.js';
import { Avatar, PRESET_AVATAR_ICONS } from './Avatar.jsx';
import { AvatarCropperModal } from './AvatarCropperModal.jsx';

const CARD_STYLE_LABELS = [
  { id: 'funky-m3', label: 'Spectrum Blue' },
  { id: 'tonal-light', label: 'Spectrum Light' },
  { id: 'sleek-dark', label: 'Spectrum Darkest' },
  { id: 'pop-lime', label: 'Spectrum Creative' }
];

// Ordered logically: Identity & Business first, followed by Workspace & System controls.
const SETTINGS_GROUPS = [
  {
    id: 'account',
    items: [
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'business', label: 'Business & Cards', icon: Briefcase },
      { id: 'services', label: 'Products & Services', icon: Tag },
      { id: 'currency', label: 'Currency & CRM', icon: Percentage }
    ]
  },
  {
    id: 'system',
    items: [
      { id: 'appearance', label: 'Appearance & Clock', icon: Contrast },
      { id: 'permissions', label: 'Permissions', icon: UserLock },
      { id: 'backup', label: 'Cloud Sync & Backup', icon: DataSettings }
    ]
  }
];

const SECTION_META = {
  profile: {
    title: 'Personal Profile',
    subtitle: 'Manage your avatar, name, personal email, phone number, and bio.'
  },
  business: {
    title: 'Business & Cards',
    subtitle: 'Review company identity, default card theme, and launch the Card Studio.'
  },
  services: {
    title: 'Products & Services',
    subtitle: 'Maintain your offerings catalog to tag incoming leads and deals.'
  },
  currency: {
    title: 'Currency & CRM Defaults',
    subtitle: 'Choose your pipeline display currency and preferred Lead Management layout.'
  },
  appearance: {
    title: 'Appearance & Clock',
    subtitle: 'Customize menu mode, design system, color scheme, clock format, and default search provider.'
  },
  permissions: {
    title: 'Chrome Permissions',
    subtitle: 'Inspect extension permissions and toggle optional alerts or Google Drive identity access.'
  },
  backup: {
    title: 'Cloud Sync & Backup',
    subtitle: 'Connect Google Drive for automatic cross-device sync, export JSON backups, or reset.'
  }
};

function SectionHeader({ sectionId }) {
  const meta = SECTION_META[sectionId] || SECTION_META.profile;
  return (
    <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
      <div className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
        <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>{meta.title}</Text>
        <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>{meta.subtitle}</Text>
      </div>
      <Divider size="S" />
    </div>
  );
}

export function SettingsModal({
  isOpen,
  state,
  initialTab = 'profile',
  onTabChange,
  onClose,
  onUpdateState,
  onReplaceState,
  onResetAll,
  onRerunOnboarding,
  onOpenBizVault,
  onOpenCardStudio,
  showToast
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [name, setName] = useState(state.profile?.name || '');
  const [email, setEmail] = useState(state.profile?.email || '');
  const [phone, setPhone] = useState(state.profile?.phone || '');
  const [tagline, setTagline] = useState(state.profile?.tagline || '');
  const [svcName, setSvcName] = useState('');
  const [svcType, setSvcType] = useState('service');
  const [svcPrice, setSvcPrice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [driveBusy, setDriveBusy] = useState(false);
  const [cropFile, setCropFile] = useState(null);
  const [permState, setPermState] = useState({
    isExtensionContext: true,
    permissions: { storage: true, alarms: true, search: true, notifications: false, identity: false }
  });

  useEffect(() => {
    setActiveTab(initialTab || 'profile');
    setConfirmReset(false);
    if (!isOpen) setCropFile(null);
  }, [initialTab, isOpen]);

  useEffect(() => {
    setName(state.profile?.name || '');
    setEmail(state.profile?.email || '');
    setPhone(state.profile?.phone || '');
    setTagline(state.profile?.tagline || '');
  }, [state.profile]);

  useEffect(() => {
    if (isOpen) {
      getPermissionsStatus().then(setPermState);
    }
  }, [isOpen]);

  const { confirmDialog, requestDelete } = useConfirmDelete();

  const handleAvatarFiles = (files) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type?.startsWith('image/')) {
      showToast('Please choose a valid image file.', 'negative');
      return;
    }
    setCropFile(file);
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) return showToast('Name cannot be empty.', 'negative');
    await onUpdateState((draft) => {
      draft.profile.name = name.trim();
      draft.profile.email = email.trim();
      draft.profile.phone = phone.trim();
      draft.profile.tagline = tagline.trim();
    });
    showToast('Profile saved!', 'positive');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `work-tab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup downloaded!', 'positive');
  };

  const handleImportFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
      await onReplaceState(parsed);
      showToast('Backup restored!', 'positive');
    } catch {
      showToast('Invalid backup JSON file.', 'negative');
    }
  };

  const currency = state.settings?.currency || 'USD';
  const biz = state.business || {};

  return (
    <>
      <DialogContainer onDismiss={onClose}>
        {isOpen && (
        <Dialog size="XL" isDismissible>
          <Heading>Settings &amp; Preferences</Heading>
          <Content>
            <div
              className={style({
                display: 'grid',
                gridTemplateColumns: { default: '1fr', sm: '[232px minmax(0, 1fr)]' },
                gap: 24,
                alignItems: 'start',
                minHeight: '[380px]'
              })}
            >
              {/* Left Sidebar Navigation */}
              <nav
                aria-label="Settings sections"
                className={`settings-nav-rail wt-settings-rail ${style({
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 12,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1',
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: 'gray-200'
                })}`}
              >
                {SETTINGS_GROUPS.map((group, idx) => (
                  <React.Fragment key={group.id}>
                    {idx > 0 && <Divider size="S" />}
                    <div className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
                      {group.items.map((sec) => {
                        const Icon = sec.icon;
                        const active = activeTab === sec.id;
                        return (
                          <ActionButton
                            key={sec.id}
                            isQuiet={!active}
                            aria-current={active ? 'page' : undefined}
                            styles={style({ width: 'full' })}
                            UNSAFE_style={{ justifyContent: 'flex-start' }}
                            onPress={() => {
                              setActiveTab(sec.id);
                              onTabChange?.(sec.id);
                              setConfirmReset(false);
                            }}
                          >
                            <Icon />
                            <Text>{sec.label}</Text>
                          </ActionButton>
                        );
                      })}
                    </div>
                  </React.Fragment>
                ))}
              </nav>

              {/* Right Active Section Pane */}
              <section
                aria-label="Active setting section"
                className={style({
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                })}
              >
                <SectionHeader sectionId={activeTab} />

                {activeTab === 'profile' && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                    <div
                      className={`wt-settings-card ${style({
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 16,
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200'
                      })}`}
                    >
                      <Avatar profile={state.profile} size={64} />
                      <div className={style({ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 12 })}>
                        <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                          <FileTrigger acceptedFileTypes={['image/*']} onSelect={handleAvatarFiles}>
                            <Button variant="secondary" size="S">
                              <Camera />
                              <Text>Upload Photo</Text>
                            </Button>
                          </FileTrigger>
                          <Button
                            variant="secondary"
                            fillStyle="outline"
                            size="S"
                            onPress={() =>
                              onUpdateState((draft) => {
                                draft.profile.avatar = { type: 'initials', value: '' };
                              })
                            }
                          >
                            Use Initials
                          </Button>
                        </div>
                        <div className={style({ display: 'flex', flexWrap: 'wrap', gap: 8 })}>
                          {PRESET_AVATARS.map((key) => {
                            const PresetIcon = PRESET_AVATAR_ICONS[key];
                            return (
                              <ToggleButton
                                key={key}
                                size="S"
                                aria-label={`Select ${key} avatar`}
                                isSelected={state.profile.avatar.type === 'preset' && state.profile.avatar.value === key}
                                onChange={() =>
                                  onUpdateState((draft) => {
                                    draft.profile.avatar = { type: 'preset', value: key };
                                  })
                                }
                              >
                                <PresetIcon />
                              </ToggleButton>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className={style({ display: 'grid', gridTemplateColumns: { default: 'minmax(0, 1fr)', sm: '[repeat(2, minmax(0, 1fr))]' }, gap: 12 })}>
                      <TextField label="Full Name" value={name} onChange={setName} />
                      <TextField label="Email Address" type="email" value={email} onChange={setEmail} />
                      <TextField label="Personal Phone" type="tel" value={phone} onChange={setPhone} placeholder="+1 555 000 1234" />
                      <TextField label="Tagline / Bio" value={tagline} onChange={setTagline} />
                    </div>

                    <div className={style({ display: 'flex', justifyContent: 'end' })}>
                      <Button variant="accent" onPress={handleSaveProfile}>
                        Save Profile
                      </Button>
                    </div>
                  </div>
                )}

                {activeTab === 'business' && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                    <div
                      className={`wt-settings-card ${style({
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16,
                        flexWrap: 'wrap',
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200'
                      })}`}
                    >
                      <div className={style({ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 })}>
                        {biz.logoDataUrl ? (
                          <div
                            style={{
                              width: biz.logoShape === 'rectangle' ? 112 : 48,
                              height: 48,
                              borderRadius: 10,
                              background: 'rgba(255,255,255,0.94)',
                              padding: biz.logoShape === 'rectangle' ? '4px 8px' : 0,
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            <img
                              src={biz.logoDataUrl}
                              alt={biz.companyName || 'Business logo'}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: biz.logoShape === 'rectangle' ? 'contain' : 'cover'
                              }}
                            />
                          </div>
                        ) : (
                          <S2Avatar src="" alt={biz.companyName || 'B'} size={48} />
                        )}
                        <div className={style({ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 })}>
                          <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                              {biz.companyName || 'Business Profile Not Set'}
                            </Text>
                            <Badge variant="neutral" fillStyle="subtle" size="S">
                              {biz.logoShape === 'rectangle' ? 'Rectangle Logo' : 'Square Logo'}
                            </Badge>
                          </div>
                          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued', truncate: true })}>
                            {[biz.role, biz.businessEmail, biz.phone].filter(Boolean).join(' · ') ||
                              'Add company details, website, and logo for vCard & PNG cards.'}
                          </Text>
                        </div>
                      </div>

                      <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                        <Button
                          variant="secondary"
                          size="S"
                          onPress={() => {
                            onClose();
                            onOpenBizVault();
                          }}
                        >
                          <LinkIcon />
                          <Text>Edit Business Info</Text>
                        </Button>
                        <Button
                          variant="accent"
                          size="S"
                          onPress={() => {
                            onClose();
                            onOpenCardStudio();
                          }}
                        >
                          <UserAvatar />
                          <Text>Open Card Studio</Text>
                        </Button>
                      </div>
                    </div>

                    <div
                      className={`wt-settings-card ${style({
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: 16,
                        alignItems: 'end'
                      })}`}
                    >
                      <Picker
                        label="Default Business Card Theme"
                        selectedKey={biz.cardStyle || 'funky-m3'}
                        onSelectionChange={(k) => {
                          const styleKey = String(k);
                          onUpdateState((draft) => {
                            draft.business.cardStyle = styleKey;
                          });
                          showToast('Card theme updated!', 'positive');
                        }}
                      >
                        {CARD_STYLE_LABELS.map((c) => (
                          <PickerItem key={c.id} id={c.id}>
                            {c.label}
                          </PickerItem>
                        ))}
                      </Picker>

                      <RadioGroup
                        label="Logo Container Shape"
                        orientation="horizontal"
                        value={biz.logoShape === 'rectangle' ? 'rectangle' : 'square'}
                        onChange={(val) => {
                          onUpdateState((draft) => {
                            draft.business.logoShape = val;
                          });
                          showToast(`Logo shape set to ${val}.`, 'positive');
                        }}
                      >
                        <Radio value="square">Square (1:1)</Radio>
                        <Radio value="rectangle">Rectangle (Wide)</Radio>
                      </RadioGroup>
                    </div>
                  </div>
                )}

                {activeTab === 'services' && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const trimmed = svcName.trim();
                        if (!trimmed) return showToast('Enter a product or service name.', 'negative');
                        await onUpdateState((draft) => {
                          draft.services = draft.services || [];
                          draft.services.push({
                            id: makeId('svc'),
                            name: trimmed,
                            type: svcType,
                            price: svcPrice.trim()
                          });
                        });
                        setSvcName('');
                        setSvcPrice('');
                        showToast('Added to Products & Services!', 'positive');
                      }}
                      className={`wt-settings-card ${style({
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                        gap: 12,
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200',
                        alignItems: 'end'
                      })}`}
                    >
                      <TextField
                        label="Product / Service Name"
                        placeholder="UI/UX Audit, SaaS Plan..."
                        value={svcName}
                        onChange={setSvcName}
                        isRequired
                      />
                      <Picker label="Category" selectedKey={svcType} onSelectionChange={(k) => setSvcType(String(k))}>
                        <PickerItem id="service">Service</PickerItem>
                        <PickerItem id="product">Product</PickerItem>
                      </Picker>
                      <TextField
                        label={`Price (${currency}, optional)`}
                        placeholder="e.g. 2500"
                        value={svcPrice}
                        onChange={setSvcPrice}
                      />
                      <Button type="submit" variant="accent">
                        <Add />
                        <Text>Add Item</Text>
                      </Button>
                    </form>

                    <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '[260px]', overflowY: 'auto' })}>
                      {(state.services || []).length === 0 ? (
                        <div className={`wt-settings-card ${style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}`}>
                          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                            No products or services yet. Add offerings above to tag incoming leads.
                          </Text>
                        </div>
                      ) : (
                        (state.services || []).map((svc) => (
                          <div
                            key={svc.id}
                            className={`wt-settings-card ${style({
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              paddingX: 12,
                              paddingY: 8,
                              borderRadius: 'lg',
                              backgroundColor: 'layer-1',
                              borderWidth: 1,
                              borderStyle: 'solid',
                              borderColor: 'gray-200'
                            })}`}
                          >
                            <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{svc.name}</Text>
                              <Badge variant="neutral" fillStyle="subtle" size="S">
                                {svc.type === 'product' ? 'Product' : 'Service'}
                              </Badge>
                              {svc.price && (
                                <Badge variant="positive" fillStyle="subtle" size="S">
                                  {formatMoney(svc.price, currency)}
                                </Badge>
                              )}
                            </div>
                            <ActionButton
                              isQuiet
                              size="S"
                              aria-label={`Remove ${svc.name}`}
                              onPress={() =>
                                requestDelete({
                                  title: `Delete "${svc.name}"?`,
                                  message: 'Remove this item from your Products & Services catalog?',
                                  confirmLabel: 'Delete Item',
                                  onConfirm: () =>
                                    onUpdateState((draft) => {
                                      draft.services = (draft.services || []).filter((x) => x.id !== svc.id);
                                    })
                                })
                              }
                            >
                              <Delete />
                            </ActionButton>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'currency' && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                    <div
                      className={`wt-settings-card ${style({
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: 16,
                        alignItems: 'center'
                      })}`}
                    >
                      <Picker
                        label="Display Currency"
                        selectedKey={currency}
                        onSelectionChange={(k) => {
                          const code = String(k);
                          onUpdateState((draft) => {
                            draft.settings.currency = code;
                          });
                          showToast(`Currency updated to ${code}`, 'positive');
                        }}
                      >
                        {CURRENCIES.map((c) => (
                          <PickerItem key={c.id} id={c.id}>
                            {c.label}
                          </PickerItem>
                        ))}
                      </Picker>

                      <div className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
                        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>PREVIEW</Text>
                        <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
                          {formatMoney(2500, currency)}
                        </Text>
                      </div>
                    </div>

                    <div
                      className={`wt-settings-card ${style({
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200'
                      })}`}
                    >
                      <RadioGroup
                        label="Default Leads View"
                        orientation="horizontal"
                        value={state.settings?.leadsViewMode || 'kanban'}
                        onChange={(val) =>
                          onUpdateState((draft) => {
                            draft.settings.leadsViewMode = val;
                          })
                        }
                      >
                        <Radio value="kanban">Kanban Board</Radio>
                        <Radio value="list">List View</Radio>
                      </RadioGroup>
                    </div>
                  </div>
                )}

                {activeTab === 'appearance' && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                    <div
                      className={`wt-settings-card ${style({
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12
                      })}`}
                    >
                      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                          Navigation Menu Mode
                        </Text>
                        <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                          Desktop &amp; tablet layout
                        </Text>
                      </div>

                      <div
                        className={style({
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                          gap: 12
                        })}
                      >
                        {[
                          {
                            id: 'horizontal',
                            label: 'Horizontal Menu',
                            badge: 'Top Bar',
                            description: 'Compact horizontal tabs pinned under the top header bar.'
                          },
                          {
                            id: 'sidebar',
                            label: 'Sidebar Mode',
                            badge: 'Sticky',
                            description: 'Full-height sticky navigation sidebar on the left.'
                          }
                        ].map((modeItem) => {
                          const currentMode = state.settings?.menuMode === 'sidebar' ? 'sidebar' : 'horizontal';
                          const selected = currentMode === modeItem.id;
                          return (
                            <button
                              key={modeItem.id}
                              type="button"
                              aria-pressed={selected}
                              className={`wt-theme-card ${selected ? 'is-selected' : ''}`}
                              onClick={() => {
                                onUpdateState((draft) => {
                                  draft.settings.menuMode = modeItem.id;
                                });
                                showToast(`Menu mode: ${modeItem.label}`, 'positive');
                              }}
                            >
                              <div className="wt-menu-swatch" aria-hidden="true">
                                <div className="wt-menu-swatch-top">
                                  <span className="wt-menu-swatch-dot" />
                                  <span className="wt-menu-swatch-dot" />
                                </div>
                                {modeItem.id === 'horizontal' ? (
                                  <>
                                    <div className="wt-menu-swatch-tabs">
                                      <span className="wt-menu-swatch-dot is-accent" />
                                      <span className="wt-menu-swatch-dot" />
                                      <span className="wt-menu-swatch-dot" />
                                      <span className="wt-menu-swatch-dot" />
                                    </div>
                                    <div className="wt-menu-swatch-content">
                                      <div className="wt-menu-swatch-box" />
                                      <div className="wt-menu-swatch-box" />
                                    </div>
                                  </>
                                ) : (
                                  <div className="wt-menu-swatch-body">
                                    <div className="wt-menu-swatch-rail">
                                      <div className="wt-menu-swatch-rail-bar is-active" />
                                      <div className="wt-menu-swatch-rail-bar" />
                                      <div className="wt-menu-swatch-rail-bar" />
                                    </div>
                                    <div className="wt-menu-swatch-content">
                                      <div className="wt-menu-swatch-box" />
                                      <div className="wt-menu-swatch-box" />
                                    </div>
                                  </div>
                                )}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{modeItem.label}</Text>
                                <Badge variant={selected ? 'accent' : 'neutral'} fillStyle="subtle" size="S">
                                  {modeItem.badge}
                                </Badge>
                              </div>
                              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                                {modeItem.description}
                              </Text>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`wt-settings-card ${style({
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12
                      })}`}
                    >
                      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                          Design System (Multi-Theme)
                        </Text>
                        <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                          Applies across both Workspace &amp; Side Panel
                        </Text>
                      </div>

                      <div
                        className={style({
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                          gap: 12
                        })}
                      >
                        {UI_THEMES.map((themeItem) => {
                          const selected = normalizeUiTheme(state.settings.uiTheme) === themeItem.id;
                          return (
                            <button
                              key={themeItem.id}
                              type="button"
                              aria-pressed={selected}
                              className={`wt-theme-card ${selected ? 'is-selected' : ''}`}
                              onClick={() => {
                                onUpdateState((draft) => {
                                  draft.settings.uiTheme = themeItem.id;
                                });
                                showToast(`Theme style: ${themeItem.label}`, 'positive');
                              }}
                            >
                              <div className={`wt-theme-swatch is-${themeItem.id}`}>
                                <div className="wt-theme-swatch-card" />
                                <div className="wt-theme-swatch-pill" />
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{themeItem.label}</Text>
                                <Badge variant={selected ? 'accent' : 'neutral'} fillStyle="subtle" size="S">
                                  {themeItem.badge}
                                </Badge>
                              </div>
                              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                                {themeItem.description}
                              </Text>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`wt-settings-card ${style({
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200'
                      })}`}
                    >
                      <RadioGroup
                        label="Color Scheme"
                        orientation="horizontal"
                        value={state.settings.themeMode}
                        onChange={(val) =>
                          onUpdateState((draft) => {
                            draft.settings.themeMode = val;
                          })
                        }
                      >
                        {THEME_MODES.map((m) => (
                          <Radio key={m.id} value={m.id}>
                            {m.label}
                          </Radio>
                        ))}
                      </RadioGroup>
                    </div>

                    <div
                      className={`wt-settings-card ${style({
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: 16,
                        alignItems: 'end'
                      })}`}
                    >
                      <Picker
                        label="Clock Format"
                        selectedKey={state.settings.clockFormat}
                        onSelectionChange={(key) =>
                          onUpdateState((draft) => {
                            draft.settings.clockFormat = String(key);
                          })
                        }
                      >
                        <PickerItem id="12h">12-hour (AM/PM)</PickerItem>
                        <PickerItem id="24h">24-hour</PickerItem>
                      </Picker>

                      <Picker
                        label="Default Web Search"
                        selectedKey={state.settings.searchEngine}
                        onSelectionChange={(key) =>
                          onUpdateState((draft) => {
                            draft.settings.searchEngine = String(key);
                          })
                        }
                      >
                        <PickerItem id="chrome-default">Chrome Default Engine</PickerItem>
                        <PickerItem id="google">Google</PickerItem>
                        <PickerItem id="duckduckgo">DuckDuckGo</PickerItem>
                      </Picker>
                    </div>

                    <Switch
                      isSelected={Boolean(state.settings.showSeconds)}
                      onChange={(checked) =>
                        onUpdateState((draft) => {
                          draft.settings.showSeconds = checked;
                        })
                      }
                    >
                      Show seconds on dashboard clock
                    </Switch>
                  </div>
                )}

                {activeTab === 'permissions' && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
                    {PERMISSION_DEFINITIONS.map((def) => {
                      const granted = permState.permissions[def.key];
                      return (
                        <div
                          key={def.key}
                          className={`wt-settings-card ${style({
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            padding: 16,
                            borderRadius: 'lg',
                            backgroundColor: 'layer-1',
                            borderWidth: 1,
                            borderStyle: 'solid',
                            borderColor: 'gray-200'
                          })}`}
                        >
                          <div className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
                            <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{def.title}</Text>
                              <Badge variant={granted ? 'positive' : 'notice'} fillStyle="subtle" size="S">
                                {granted && <CheckmarkCircle />}
                                <Text>{granted ? 'Granted' : 'Not Granted'}</Text>
                              </Badge>
                            </div>
                            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>{def.description}</Text>
                          </div>
                          {def.key === 'notifications' &&
                            (granted ? (
                              <Button
                                variant="secondary"
                                size="S"
                                onPress={async () => {
                                  await removeOptionalPermission(def.key);
                                  setPermState(await getPermissionsStatus());
                                  showToast(`${def.title} disabled.`);
                                }}
                              >
                                Disable
                              </Button>
                            ) : (
                              <Button
                                variant="accent"
                                size="S"
                                onPress={async () => {
                                  const ok = await requestOptionalPermission(def.key);
                                  setPermState(await getPermissionsStatus());
                                  showToast(
                                    ok ? `${def.title} enabled!` : 'Permission declined.',
                                    ok ? 'positive' : 'neutral'
                                  );
                                }}
                              >
                                Enable
                              </Button>
                            ))}
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeTab === 'backup' && (
                  <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
                    {/* Google Drive Auto-Sync Card */}
                    {(() => {
                      const ds = state.driveSync || {};
                      const isConnected = Boolean(ds.enabled);
                      const extRuntime = isDriveSyncRuntimeAvailable();
                      const lastSyncLabel = ds.lastSyncedAt
                        ? new Intl.DateTimeFormat(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          }).format(new Date(ds.lastSyncedAt))
                        : 'Never';

                      return (
                        <div
                          className={`wt-settings-card ${style({
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 12,
                            padding: 16,
                            borderRadius: 'lg',
                            backgroundColor: 'layer-1',
                            borderWidth: 1,
                            borderStyle: 'solid',
                            borderColor: 'gray-200'
                          })}`}
                        >
                          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
                            <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                              {isConnected ? (
                                ds.lastError ? <CloudStateError /> : <CloudStateOnline />
                              ) : (
                                <CloudStateDisconnected />
                              )}
                              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                                Google Drive Auto-Sync
                              </Text>
                              <Badge
                                variant={
                                  ds.lastError
                                    ? 'negative'
                                    : isConnected
                                    ? ds.pendingChanges
                                      ? 'notice'
                                      : 'positive'
                                    : 'neutral'
                                }
                                fillStyle="subtle"
                                size="S"
                              >
                                {ds.lastError
                                  ? 'Attention Needed'
                                  : isConnected
                                  ? ds.pendingChanges
                                    ? 'Pending Sync'
                                    : 'Connected'
                                  : 'Not Connected'}
                              </Badge>
                            </div>

                            {isConnected && (
                              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                                {ds.accountEmail ? `${ds.accountEmail} · ` : ''}Last sync: {lastSyncLabel}
                              </Text>
                            )}
                          </div>

                          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                            Keep local storage instant &amp; offline-first while automatically backing up and merging your leads, invoices, tasks, prompts, and PIN-encrypted vault across devices via your own Google Drive.{' '}
                            <a
                              href={PRIVACY_POLICY_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: '#5b82ff', textDecoration: 'underline' }}
                            >
                              Privacy Policy
                            </a>
                            {' · '}
                            <a
                              href={TERMS_OF_SERVICE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: '#5b82ff', textDecoration: 'underline' }}
                            >
                              Terms of Service
                            </a>
                          </Text>

                          {!extRuntime && (
                            <div
                              className={style({
                                padding: 12,
                                borderRadius: 'default',
                                backgroundColor: 'layer-2',
                                borderWidth: 1,
                                borderStyle: 'solid',
                                borderColor: 'gray-200'
                              })}
                            >
                              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                                Google Drive OAuth uses Chrome’s native Identity API and becomes active once Work Tab is loaded inside Chrome (chrome://extensions).
                              </Text>
                            </div>
                          )}

                          {ds.lastError && (
                            <div
                              className={style({
                                padding: 12,
                                borderRadius: 'default',
                                backgroundColor: 'negative-subtle',
                                borderWidth: 1,
                                borderStyle: 'solid',
                                borderColor: 'negative'
                              })}
                            >
                              <Text styles={style({ font: 'body-xs' })}>{ds.lastError}</Text>
                            </div>
                          )}

                          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
                            {isConnected ? (
                              <Switch
                                isSelected={ds.autoSync !== false}
                                onChange={(checked) =>
                                  onUpdateState(
                                    (draft) => {
                                      draft.driveSync.autoSync = checked;
                                    },
                                    { markDirty: false, trackDeletions: false }
                                  )
                                }
                              >
                                Auto-sync changes in background
                              </Switch>
                            ) : (
                              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                                Sync file: work-tab-sync.json (Vault stays PIN-encrypted)
                              </Text>
                            )}

                            <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                              {!isConnected ? (
                                <Button
                                  variant="accent"
                                  size="S"
                                  isDisabled={driveBusy}
                                  onPress={async () => {
                                    setDriveBusy(true);
                                    try {
                                      const res = await connectGoogleDrive({
                                        folderScope: 'appdata'
                                      });
                                      if (res?.state) {
                                        await onReplaceState(res.state, { markDirty: false, trackDeletions: false });
                                      }
                                      setPermState(await getPermissionsStatus());
                                      showToast('Connected & synced with Google Drive!', 'positive');
                                    } catch (err) {
                                      showToast(err?.message || 'Could not connect Google Drive.', 'negative');
                                    } finally {
                                      setDriveBusy(false);
                                    }
                                  }}
                                >
                                  <Cloud />
                                  <Text>{driveBusy ? 'Connecting...' : 'Connect Google Drive'}</Text>
                                </Button>
                              ) : (
                                <>
                                  <Button
                                    variant="accent"
                                    size="S"
                                    isDisabled={driveBusy}
                                    onPress={async () => {
                                      setDriveBusy(true);
                                      try {
                                        const res = await syncWithGoogleDrive({ interactive: true, forceUpload: false });
                                        if (res?.state) {
                                          await onReplaceState(res.state, { markDirty: false, trackDeletions: false });
                                        }
                                        showToast('Synced with Google Drive!', 'positive');
                                      } catch (err) {
                                        showToast(err?.message || 'Sync failed.', 'negative');
                                      } finally {
                                        setDriveBusy(false);
                                      }
                                    }}
                                  >
                                    <UploadToCloud />
                                    <Text>{driveBusy ? 'Syncing...' : 'Sync Now'}</Text>
                                  </Button>

                                  <ActionButton
                                    size="S"
                                    isDisabled={driveBusy}
                                    onPress={async () => {
                                      setDriveBusy(true);
                                      try {
                                        const res = await syncWithGoogleDrive({ interactive: true, forcePull: true });
                                        if (res?.state) {
                                          await onReplaceState(res.state, { markDirty: false, trackDeletions: false });
                                        }
                                        showToast('Merged latest data from Google Drive!', 'positive');
                                      } catch (err) {
                                        showToast(err?.message || 'Pull from Drive failed.', 'negative');
                                      } finally {
                                        setDriveBusy(false);
                                      }
                                    }}
                                  >
                                    <Refresh />
                                    <Text>Pull from Drive</Text>
                                  </ActionButton>

                                  <ActionButton
                                    size="S"
                                    isDisabled={driveBusy}
                                    onPress={() =>
                                      requestDelete({
                                        title: 'Disconnect Google Drive?',
                                        message:
                                          'Disconnect automatic Google Drive sync? Your local workspace data stays untouched on this device.',
                                        confirmLabel: 'Disconnect',
                                        onConfirm: async () => {
                                          const next = await disconnectGoogleDrive();
                                          await onReplaceState(next, { markDirty: false, trackDeletions: false });
                                          showToast('Disconnected Google Drive.');
                                        }
                                      })
                                    }
                                  >
                                    <Text>Disconnect</Text>
                                  </ActionButton>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                    <div
                      className={`wt-settings-card ${style({
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200'
                      })}`}
                    >
                      <div className={style({ display: 'flex', flexDirection: 'column', gap: 2 })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Export Local Backup (JSON)</Text>
                        <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                          Download all profile, business links, leads, todos, reminders, and notes.
                        </Text>
                      </div>
                      <Button variant="secondary" size="S" onPress={handleExportJson}>
                        <Download />
                        <Text>Export JSON</Text>
                      </Button>
                    </div>

                    <div
                      className={`wt-settings-card ${style({
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200'
                      })}`}
                    >
                      <div className={style({ display: 'flex', flexDirection: 'column', gap: 2 })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Import Backup (JSON)</Text>
                        <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                          Restore from a previously exported backup file.
                        </Text>
                      </div>
                      <FileTrigger acceptedFileTypes={['application/json']} onSelect={handleImportFiles}>
                        <Button variant="secondary" fillStyle="outline" size="S">
                          <Upload />
                          <Text>Import JSON</Text>
                        </Button>
                      </FileTrigger>
                    </div>

                    <div
                      className={`wt-settings-card ${style({
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'gray-200'
                      })}`}
                    >
                      <div className={style({ display: 'flex', flexDirection: 'column', gap: 2 })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Re-run Onboarding Wizard</Text>
                        <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                          Walk through theme, profile card, and permissions setup again.
                        </Text>
                      </div>
                      <Button
                        variant="secondary"
                        fillStyle="outline"
                        size="S"
                        onPress={async () => {
                          onClose();
                          await onRerunOnboarding();
                        }}
                      >
                        <Refresh />
                        <Text>Run Onboarding</Text>
                      </Button>
                    </div>

                    <div
                      className={`wt-settings-danger ${style({
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: 16,
                        borderRadius: 'lg',
                        backgroundColor: 'negative-subtle',
                        borderWidth: 1,
                        borderStyle: 'solid',
                        borderColor: 'negative'
                      })}`}
                    >
                      <div className={style({ display: 'flex', flexDirection: 'column', gap: 2 })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Reset Everything</Text>
                        <Text styles={style({ font: 'body-sm' })}>Clears all local storage data and starts fresh.</Text>
                      </div>
                      {!confirmReset ? (
                        <Button variant="negative" size="S" onPress={() => setConfirmReset(true)}>
                          <Delete />
                          <Text>Reset Data</Text>
                        </Button>
                      ) : (
                        <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                          <Button variant="secondary" size="S" onPress={() => setConfirmReset(false)}>
                            Cancel
                          </Button>
                          <Button
                            variant="negative"
                            size="S"
                            onPress={async () => {
                              onClose();
                              await onResetAll();
                            }}
                          >
                            Confirm Reset
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </Content>
          <Footer>
            <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
              <Button variant="secondary" onPress={onClose}>
                Done
              </Button>
            </div>
          </Footer>
        </Dialog>
        )}
      </DialogContainer>
      {confirmDialog}
      <AvatarCropperModal
        file={cropFile}
        showToast={showToast}
        onCancel={() => setCropFile(null)}
        onConfirm={async (croppedDataUrl) => {
          await onUpdateState((draft) => {
            draft.profile.avatar = { type: 'upload', value: croppedDataUrl };
          });
          setCropFile(null);
          showToast('Avatar cropped & updated!', 'positive');
        }}
      />
    </>
  );
}
