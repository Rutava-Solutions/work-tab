import React, { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  ButtonGroup,
  Content,
  Divider,
  FileTrigger,
  Heading,
  InlineAlert,
  ProgressBar,
  Radio,
  RadioGroup,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  TextField,
  ToggleButton
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Bell,
  Camera,
  CheckmarkCircle,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudStateOnline,
  ImageAdd
} from '../ui/icons.jsx';
import { connectGoogleDrive, isDriveSyncRuntimeAvailable } from '../utils/googleDriveSync.js';
import { PRESET_AVATARS, compressLogoImage } from '../utils/image.js';
import {
  PERMISSION_DEFINITIONS,
  getPermissionsStatus,
  requestOptionalPermission
} from '../utils/permissions.js';
import { makeId } from '../utils/storage.js';
import { THEME_MODES } from '../utils/theme.js';
import { Avatar, PRESET_AVATAR_ICONS } from './Avatar.jsx';
import { AvatarCropperModal } from './AvatarCropperModal.jsx';

export function Onboarding({ initialState, onComplete, onPreviewTheme, showToast }) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState(() => structuredClone(initialState));
  const [cropFile, setCropFile] = useState(null);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveStatus, setDriveStatus] = useState(null); // { tone: 'positive' | 'info' | 'negative', message: string }
  const [permState, setPermState] = useState({
    isExtensionContext: true,
    permissions: { storage: true, alarms: true, search: true, notifications: false }
  });

  useEffect(() => {
    getPermissionsStatus().then(setPermState);
  }, []);

  const updateSettings = (patch) => {
    setDraft((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    if (patch.themeMode && onPreviewTheme) {
      onPreviewTheme(patch.themeMode);
    }
  };

  const updateProfile = (patch) => {
    setDraft((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  };

  const updateBusiness = (patch) => {
    setDraft((prev) => ({ ...prev, business: { ...prev.business, ...patch } }));
  };

  const handleAvatarFiles = (files) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type?.startsWith('image/')) {
      showToast('Please choose a valid image file.', 'negative');
      return;
    }
    setCropFile(file);
  };

  const handleLogoFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressLogoImage(file);
      updateBusiness({ logoDataUrl: dataUrl });
    } catch (err) {
      showToast(err.message || 'Could not load business logo', 'negative');
    }
  };

  const handleRequestNotifications = async () => {
    const granted = await requestOptionalPermission('notifications');
    const updated = await getPermissionsStatus();
    setPermState(updated);
    showToast(
      granted ? 'Notifications enabled!' : 'Notifications stayed off (you can enable later).',
      granted ? 'positive' : 'neutral'
    );
  };

  const handleConnectGoogleDrive = async () => {
    if (driveBusy) return;
    setDriveBusy(true);
    setDriveStatus(null);
    try {
      const res = await connectGoogleDrive({ folderScope: 'appdata' });
      const synced = res?.state;
      const hasSavedWorkspace = Boolean(
        res?.restoredFromBackup &&
          synced &&
          (synced.onboardingCompleted ||
            synced.profile?.name?.trim() ||
            (synced.clients?.length || 0) > 0 ||
            (synced.leads?.length || 0) > 0 ||
            (synced.invoices?.length || 0) > 0 ||
            (synced.notes?.length || 0) > 0 ||
            (synced.prompts?.length || 0) > 0 ||
            synced.vault?.isSetup)
      );

      if (hasSavedWorkspace) {
        showToast('Workspace restored from Google Drive!', 'positive');
        await onComplete({ ...synced, onboardingCompleted: true });
        return;
      }

      if (synced) {
        setDraft((prev) => ({
          ...prev,
          driveSync: synced.driveSync,
          profile: {
            ...prev.profile,
            name: prev.profile?.name?.trim() ? prev.profile.name : synced.driveSync?.accountName || '',
            email: prev.profile?.email?.trim() ? prev.profile.email : synced.driveSync?.accountEmail || ''
          }
        }));
      }
      const acct = synced?.driveSync?.accountEmail ? ` (${synced.driveSync.accountEmail})` : '';
      setDriveStatus({
        tone: 'info',
        message: `Connected${acct}. No previous Work Tab backup was found — auto-sync is now enabled and your profile details are pre-filled below.`
      });
      showToast('Google Drive connected! Auto-sync is enabled.', 'positive');
      setStep(2);
    } catch (err) {
      const msg = err?.message || 'Could not connect Google Drive.';
      setDriveStatus({ tone: 'negative', message: msg });
      showToast(msg, 'negative');
    } finally {
      setDriveBusy(false);
    }
  };

  const finish = async (skipBiz = false) => {
    const finalDraft = structuredClone(draft);
    if (skipBiz) {
      finalDraft.business.companyName = '';
      finalDraft.business.role = '';
    }
    finalDraft.onboardingCompleted = true;
    await onComplete(finalDraft);
  };

  const handleNext = async () => {
    if (step === 2) {
      const name = draft.profile.name.trim();
      const email = draft.profile.email.trim();
      if (!name) {
        showToast('Please enter your name for your profile card.', 'negative');
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Please enter a valid email address.', 'negative');
        return;
      }
      updateProfile({
        name,
        email,
        tagline: draft.profile.tagline.trim()
      });
      setPermState(await getPermissionsStatus());
    }

    if (step < 4) {
      setStep((s) => s + 1);
    } else {
      await finish(false);
    }
  };

  const primaryLinkUrl = draft.business.links?.[0]?.url || '';
  const notifGranted = permState.permissions.notifications;

  return (
    <section
      aria-label="Onboarding setup"
      className={style({
        minHeight: 'screen',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: { default: 12, sm: 24 }
      })}
    >
      <div
        className={style({
          width: 'full',
          maxWidth: '[660px]',
          backgroundColor: 'layer-2',
          borderRadius: 'xl',
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: 'gray-200',
          boxShadow: 'elevated',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        })}
      >
        <div className={style({ padding: 24, backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 12 })}>
          <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 })}>
            <div className={style({ display: 'flex', alignItems: 'center', gap: 12 })}>
              <img
                src="./assets/work-tab-logo.webp"
                alt="Work Tab"
                style={{ width: 28, height: 28, borderRadius: 7, objectFit: 'cover', display: 'block' }}
              />
              <Badge variant="accent" fillStyle="subtle">
                Work Tab
              </Badge>
            </div>
            <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>Step {step} of 4</Text>
          </div>
          <ProgressBar
            aria-label="Onboarding progress"
            value={(step / 4) * 100}
            styles={style({ width: 'full' })}
          />
        </div>

        <Divider size="S" />

        <div className={style({ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 })}>
          {step === 1 && (
            <>
              <div>
                <Heading level={1} styles={style({ font: 'heading-lg', margin: 0 })}>
                  Choose your Spectrum theme
                </Heading>
                <Text styles={style({ font: 'body', color: 'neutral-subdued', display: 'block', marginTop: 4 })}>
                  Select Light, Dark, or follow your system preference. You can change this anytime.
                </Text>
              </div>

              <RadioGroup
                label="Color Scheme"
                value={draft.settings.themeMode}
                onChange={(val) => updateSettings({ themeMode: val })}
              >
                {THEME_MODES.map((m) => (
                  <Radio key={m.id} value={m.id}>
                    {m.label}
                  </Radio>
                ))}
              </RadioGroup>

              <Divider size="S" />

              <div
                className={`wt-subcard ${style({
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
                <div
                  className={style({
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap'
                  })}
                >
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 })}>
                    <div className="wt-perm-icon-box" aria-hidden="true">
                      {draft.driveSync?.enabled ? <CloudStateOnline /> : <Cloud />}
                    </div>
                    <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 })}>
                      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                          Already used Work Tab before?
                        </Text>
                        {draft.driveSync?.enabled && (
                          <Badge variant="positive" fillStyle="subtle" size="S">
                            Connected
                          </Badge>
                        )}
                      </div>
                      <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                        Connect Google Drive once to restore your profile, CRM, invoices, prompts, and vault automatically—no need to fill setup again.
                      </Text>
                    </div>
                  </div>

                  <Button
                    variant="accent"
                    size="S"
                    isDisabled={driveBusy}
                    onPress={handleConnectGoogleDrive}
                  >
                    <Cloud />
                    <Text>
                      {driveBusy
                        ? 'Syncing...'
                        : draft.driveSync?.enabled
                        ? 'Sync Google Drive'
                        : 'Connect Google Drive'}
                    </Text>
                  </Button>
                </div>

                {!isDriveSyncRuntimeAvailable() && !driveStatus && (
                  <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                    Google Drive OAuth activates automatically inside the Chrome extension (chrome://extensions).
                  </Text>
                )}

                {driveStatus && (
                  <InlineAlert variant={driveStatus.tone === 'negative' ? 'negative' : 'informative'}>
                    <Heading>{driveStatus.tone === 'negative' ? 'Drive Sync Unavailable' : 'Google Drive Connected'}</Heading>
                    <Content>{driveStatus.message}</Content>
                  </InlineAlert>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <Heading level={1} styles={style({ font: 'heading-lg', margin: 0 })}>
                  Create your Profile Card
                </Heading>
                <Text styles={style({ font: 'body', color: 'neutral-subdued', display: 'block', marginTop: 4 })}>
                  Used for your personal greeting, top-bar card, and pre-filling your shareable business card.
                </Text>
              </div>

              <div
                className={style({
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
                })}
              >
                <Avatar profile={draft.profile} size={64} />
                <div className={style({ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 12 })}>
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
                      onPress={() => updateProfile({ avatar: { type: 'initials', value: '' } })}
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
                          isSelected={draft.profile.avatar.type === 'preset' && draft.profile.avatar.value === key}
                          onChange={() => updateProfile({ avatar: { type: 'preset', value: key } })}
                        >
                          <PresetIcon />
                        </ToggleButton>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 })}>
                <TextField
                  label="Your Name"
                  isRequired
                  placeholder="e.g. Alex Rivera"
                  value={draft.profile.name}
                  onChange={(val) => updateProfile({ name: val })}
                />
                <TextField
                  label="Email Address"
                  type="email"
                  isRequired
                  placeholder="e.g. alex@studio.dev"
                  value={draft.profile.email}
                  onChange={(val) => updateProfile({ email: val })}
                />
                <TextField
                  label="Personal Phone (Optional)"
                  type="tel"
                  placeholder="e.g. +1 555 000 1234"
                  value={draft.profile.phone || ''}
                  onChange={(val) => updateProfile({ phone: val })}
                />
                <TextField
                  label="Short Bio / Tagline"
                  placeholder="Product Designer, Builder"
                  value={draft.profile.tagline}
                  onChange={(val) => updateProfile({ tagline: val })}
                />
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <Heading level={1} styles={style({ font: 'heading-lg', margin: 0 })}>
                  Permissions &amp; Setup Check
                </Heading>
                <Text styles={style({ font: 'body', color: 'neutral-subdued', display: 'block', marginTop: 4 })}>
                  Review what this extension uses so your reminders, search, and offline storage work smoothly.
                </Text>
              </div>

              <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
                {PERMISSION_DEFINITIONS.map((def) => {
                  const isGranted = permState.permissions[def.key];
                  return (
                    <div
                      key={def.key}
                      className={style({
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
                      })}
                    >
                      <div className={style({ display: 'flex', flexDirection: 'column', gap: 4 })}>
                        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                          <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{def.title}</Text>
                          <Badge variant={isGranted ? 'positive' : 'notice'} fillStyle="subtle" size="S">
                            {isGranted && <CheckmarkCircle />}
                            <Text>{isGranted ? 'Granted' : def.optional ? 'Optional' : 'Extension API'}</Text>
                          </Badge>
                        </div>
                        <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>{def.description}</Text>
                      </div>
                      {def.key === 'notifications' && !isGranted && (
                        <Button variant="accent" size="S" onPress={handleRequestNotifications}>
                          <Bell />
                          <Text>Enable</Text>
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              {!permState.isExtensionContext ? (
                <InlineAlert variant="informative">
                  <Heading>Preview Mode</Heading>
                  <Content>
                    Chrome API permissions activate once you load the built extension in chrome://extensions.
                  </Content>
                </InlineAlert>
              ) : notifGranted ? (
                <InlineAlert variant="positive">
                  <Heading>Desktop notifications enabled</Heading>
                  <Content>Timed reminders will alert you even when no new tab is open.</Content>
                </InlineAlert>
              ) : (
                <InlineAlert variant="neutral">
                  <Heading>Optional notifications skipped</Heading>
                  <Content>
                    In-tab reminder badges still work, and you can enable desktop popups anytime in Settings.
                  </Content>
                </InlineAlert>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <div>
                <Heading level={1} styles={style({ font: 'heading-lg', margin: 0 })}>
                  Quick Business Setup (Optional)
                </Heading>
                <Text styles={style({ font: 'body', color: 'neutral-subdued', display: 'block', marginTop: 4 })}>
                  Save your business logo, info, and go-to link so your Business Card and Share Kit are ready immediately.
                </Text>
              </div>

              <div
                className={style({
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: 16,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1',
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: 'gray-200'
                })}
              >
                <div className={style({ display: 'flex', alignItems: 'center', gap: 12 })}>
                  {draft.business.logoDataUrl ? (
                    <div
                      style={{
                        width: draft.business.logoShape === 'rectangle' ? 108 : 52,
                        height: 52,
                        borderRadius: 10,
                        background: 'rgba(255,255,255,0.92)',
                        padding: draft.business.logoShape === 'rectangle' ? '4px 8px' : 0,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <img
                        src={draft.business.logoDataUrl}
                        alt="Business logo"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: draft.business.logoShape === 'rectangle' ? 'contain' : 'cover',
                          display: 'block'
                        }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        width: draft.business.logoShape === 'rectangle' ? 108 : 52,
                        height: 52
                      }}
                      className={style({
                        borderRadius: 'lg',
                        backgroundColor: 'accent-subtle',
                        color: 'accent-1100',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        font: 'title-sm',
                        fontWeight: 'bold'
                      })}
                    >
                      {(draft.business.companyName || 'LOGO').slice(0, 4).toUpperCase()}
                    </div>
                  )}

                  <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                    <FileTrigger acceptedFileTypes={['image/*']} onSelect={handleLogoFiles}>
                      <Button variant="secondary" size="S">
                        <ImageAdd />
                        <Text>Upload Logo</Text>
                      </Button>
                    </FileTrigger>
                    {draft.business.logoDataUrl && (
                      <Button
                        variant="secondary"
                        fillStyle="outline"
                        size="S"
                        onPress={() => updateBusiness({ logoDataUrl: '' })}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>

                <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                  <Text styles={style({ font: 'ui-sm', color: 'neutral-subdued' })}>Logo Shape</Text>
                  <SegmentedControl
                    aria-label="Business logo shape"
                    selectedKey={draft.business.logoShape || 'square'}
                    onSelectionChange={(k) => updateBusiness({ logoShape: String(k) })}
                  >
                    <SegmentedControlItem id="square">Square</SegmentedControlItem>
                    <SegmentedControlItem id="rectangle">Rectangle</SegmentedControlItem>
                  </SegmentedControl>
                </div>
              </div>

              <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 })}>
                <TextField
                  label="Business / Brand Name"
                  placeholder="e.g. Work Tab Studio"
                  value={draft.business.companyName}
                  onChange={(val) => updateBusiness({ companyName: val })}
                />
                <TextField
                  label="Role / Title"
                  placeholder="e.g. Founder & Designer"
                  value={draft.business.role}
                  onChange={(val) => updateBusiness({ role: val })}
                />
                <TextField
                  label="Website / Portfolio"
                  type="url"
                  placeholder="https://yourbrand.com"
                  value={draft.business.website}
                  onChange={(val) => updateBusiness({ website: val })}
                />
                <TextField
                  label="Phone / WhatsApp"
                  type="tel"
                  placeholder="+1 555 234 5678"
                  value={draft.business.phone}
                  onChange={(val) => updateBusiness({ phone: val })}
                />
              </div>

              <TextField
                label="Primary Social / Booking Link (Optional)"
                type="url"
                placeholder="https://linkedin.com/in/yourname"
                value={primaryLinkUrl}
                onChange={(val) => {
                  if (!val.trim()) {
                    updateBusiness({ links: [] });
                  } else if (draft.business.links.length === 0) {
                    updateBusiness({
                      links: [{ id: makeId('lnk'), label: 'Primary Link', url: val, category: 'social', pinned: true }]
                    });
                  } else {
                    const nextLinks = [...draft.business.links];
                    nextLinks[0] = { ...nextLinks[0], url: val };
                    updateBusiness({ links: nextLinks });
                  }
                }}
              />
            </>
          )}
        </div>

        <Divider size="S" />

        <div
          className={style({
            paddingX: 24,
            paddingY: 16,
            backgroundColor: 'layer-1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          })}
        >
          <div>
            {step > 1 ? (
              <Button variant="secondary" fillStyle="outline" onPress={() => setStep((s) => Math.max(1, s - 1))}>
                <ChevronLeft />
                <Text>Back</Text>
              </Button>
            ) : (
              <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>
                Stored 100% locally in Chrome
              </Text>
            )}
          </div>
          <ButtonGroup>
            {step === 4 && (
              <Button variant="secondary" onPress={() => finish(true)}>
                Skip for now
              </Button>
            )}
            <Button variant="accent" onPress={handleNext}>
              <Text>{step === 4 ? 'Launch New Tab' : 'Continue'}</Text>
              <ChevronRight />
            </Button>
          </ButtonGroup>
        </div>
      </div>

      <AvatarCropperModal
        file={cropFile}
        showToast={showToast}
        onCancel={() => setCropFile(null)}
        onConfirm={(croppedDataUrl) => {
          updateProfile({ avatar: { type: 'upload', value: croppedDataUrl } });
          setCropFile(null);
          showToast('Avatar cropped & updated!', 'positive');
        }}
      />
    </section>
  );
}
