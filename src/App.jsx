import React, { useCallback, useEffect, useState } from 'react';
import {
  ActionButton,
  Avatar as S2Avatar,
  Button,
  Provider,
  Tab,
  TabList,
  Tabs,
  Text,
  ToastContainer,
  ToastQueue
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Bell from '@react-spectrum/s2/icons/Bell';
import CheckBoxIcon from '@react-spectrum/s2/icons/CheckBox';
import CloudStateDisconnected from '@react-spectrum/s2/icons/CloudStateDisconnected';
import CloudStateError from '@react-spectrum/s2/icons/CloudStateError';
import CloudStateInProgress from '@react-spectrum/s2/icons/CloudStateInProgress';
import CloudStateOnline from '@react-spectrum/s2/icons/CloudStateOnline';
import CloudStatePending from '@react-spectrum/s2/icons/CloudStatePending';
import Contrast from '@react-spectrum/s2/icons/Contrast';
import DataIcon from '@react-spectrum/s2/icons/Data';
import Download from '@react-spectrum/s2/icons/Download';
import Email from '@react-spectrum/s2/icons/Email';
import FileIcon from '@react-spectrum/s2/icons/File';
import FileText from '@react-spectrum/s2/icons/FileText';
import Files from '@react-spectrum/s2/icons/Files';
import HomeIcon from '@react-spectrum/s2/icons/Home';
import InfoCircle from '@react-spectrum/s2/icons/InfoCircle';
import Lock from '@react-spectrum/s2/icons/Lock';
import People from '@react-spectrum/s2/icons/People';
import PromptIcon from '@react-spectrum/s2/icons/Prompt';
import SearchIcon from '@react-spectrum/s2/icons/Search';
import Settings from '@react-spectrum/s2/icons/Settings';
import User from '@react-spectrum/s2/icons/User';
import UserGroup from '@react-spectrum/s2/icons/UserGroup';
import Wallet from '@react-spectrum/s2/icons/Wallet';
import { AboutAgencyModal } from './components/AboutAgencyModal.jsx';
import { AddLinkModal } from './components/AddLinkModal.jsx';
import { PRESET_AVATAR_ICONS } from './components/Avatar.jsx';
import { BusinessVaultModal } from './components/BusinessVaultModal.jsx';
import { CardStudioModal } from './components/CardStudioModal.jsx';
import { LeadDetailModal } from './components/LeadDetailModal.jsx';
import { MobileBottomNav } from './components/MobileBottomNav.jsx';
import { Onboarding } from './components/Onboarding.jsx';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage.jsx';
import { ProfileCardModal } from './components/ProfileCardModal.jsx';
import { QuickAddModal } from './components/QuickAddModal.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { TermsOfServicePage } from './components/TermsOfServicePage.jsx';
import { TopbarSearch } from './components/TopbarSearch.jsx';
import { todayIsoDate } from './utils/billing.js';
import { isDriveSyncRuntimeAvailable, syncWithGoogleDrive } from './utils/googleDriveSync.js';
import { materializeDueRecurringTasks } from './utils/recurring.js';
import {
  DEFAULT_STATE,
  loadState,
  resetState,
  saveState,
  subscribeStateChanges,
  updateState
} from './utils/storage.js';
import { getS2ColorScheme, nextThemeMode, applyDocumentTheme, resolveIsDark } from './utils/theme.js';
import { buildVCardString, downloadTextFile } from './utils/vcard.js';
import { AnalyticsWidget } from './widgets/AnalyticsWidget.jsx';
import { BillingWidget } from './widgets/BillingWidget.jsx';
import { ClientsWidget } from './widgets/ClientsWidget.jsx';
import { EmailTemplatesWidget } from './widgets/EmailTemplatesWidget.jsx';
import { ExpensesWidget } from './widgets/ExpensesWidget.jsx';
import { HomeDashboard } from './widgets/HomeDashboard.jsx';
import { LeadsWidget } from './widgets/LeadsWidget.jsx';
import { NotesWidget } from './widgets/NotesWidget.jsx';
import { PromptsWidget } from './widgets/PromptsWidget.jsx';
import { RemindersWidget } from './widgets/RemindersWidget.jsx';
import { TodosWidget } from './widgets/TodosWidget.jsx';
import { VaultWidget } from './widgets/VaultWidget.jsx';

export function App() {
  const [state, setState] = useState(null);
  const [previewThemeMode, setPreviewThemeMode] = useState(null);
  const [modal, setModal] = useState(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [prefillClient, setPrefillClient] = useState(null);
  const [driveSyncing, setDriveSyncing] = useState(false);

  const showToast = useCallback((message, variant = 'neutral') => {
    if (variant === 'positive') ToastQueue.positive(message, { timeout: 2600 });
    else if (variant === 'negative') ToastQueue.negative(message, { timeout: 3000 });
    else if (variant === 'info') ToastQueue.info(message, { timeout: 2600 });
    else ToastQueue.neutral(message, { timeout: 2600 });
  }, []);

  useEffect(() => {
    let mounted = true;
    loadState().then((loaded) => {
      if (!mounted) return;
      const requestedSection = new URLSearchParams(window.location.search).get('section');
      const allowed = [
        'home',
        'todos',
        'reminders',
        'notes',
        'clients',
        'leads',
        'quotes',
        'invoices',
        'expenses',
        'templates',
        'prompts',
        'analytics',
        'vault'
      ];
      const todayIso = todayIsoDate(0);
      const hasDueRecurring = (loaded.recurringTasks || []).some(
        (r) => r.active && r.nextDueDate && r.nextDueDate <= todayIso
      );
      const needsSectionUpdate =
        requestedSection && allowed.includes(requestedSection) && loaded.settings?.activeSection !== requestedSection;

      if (hasDueRecurring || needsSectionUpdate) {
        updateState((draft) => {
          if (hasDueRecurring) materializeDueRecurringTasks(draft, todayIso);
          if (needsSectionUpdate) draft.settings.activeSection = requestedSection;
        }).then((updated) => {
          if (mounted) setState(updated);
        });
        return;
      }
      setState(loaded);
    });
    const unsubscribe = subscribeStateChanges((next) => {
      setState(next);
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const handleUpdateState = useCallback(async (updater, options) => {
    const next = await updateState(updater, options);
    setState(next);
    return next;
  }, []);

  const handleReplaceState = useCallback(async (raw, options) => {
    const next = await saveState(raw, options);
    setState(next);
    return next;
  }, []);

  const handleResetAll = useCallback(async () => {
    const fresh = await resetState();
    setPreviewThemeMode(null);
    setState(fresh);
  }, []);

  const activeThemeMode = previewThemeMode || state?.settings?.themeMode || 'system';
  const colorScheme = getS2ColorScheme(activeThemeMode);
  const isDarkTheme = resolveIsDark(activeThemeMode);
  const activeUiTheme = state?.settings?.uiTheme || 'stock';
  const safeName = (state?.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const activeSection = state?.settings?.activeSection || 'home';

  const normalizedPath =
    typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : '';
  const isPrivacyRoute = normalizedPath === '/privacy_policy';
  const isTermsRoute = normalizedPath === '/terms_of_service';

  useEffect(() => {
    applyDocumentTheme(activeUiTheme, isDarkTheme);
  }, [activeUiTheme, isDarkTheme]);

  const setActiveSection = useCallback(
    async (sectionId) => {
      await handleUpdateState((draft) => {
        draft.settings.activeSection = sectionId;
      });
      window.scrollTo(0, 0);
    },
    [handleUpdateState]
  );

  useEffect(() => {
    if (state?.onboardingCompleted) {
      window.scrollTo(0, 0);
    }
  }, [state?.onboardingCompleted]);

  // Foreground pull-on-open & debounced auto-push for Google Drive Sync
  useEffect(() => {
    if (!state?.driveSync?.enabled || !state?.driveSync?.autoSync || !isDriveSyncRuntimeAvailable()) return;
    let cancelled = false;
    setDriveSyncing(true);
    syncWithGoogleDrive({ interactive: false })
      .then((res) => {
        if (!cancelled && res?.state) setState(res.state);
      })
      .catch(() => {
        // Silent background attempt; manual/settings UI surfaces auth issues cleanly
      })
      .finally(() => {
        if (!cancelled) setDriveSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [state?.driveSync?.enabled]);

  useEffect(() => {
    if (
      !state?.driveSync?.enabled ||
      !state?.driveSync?.autoSync ||
      !state?.driveSync?.pendingChanges ||
      !isDriveSyncRuntimeAvailable()
    ) {
      return;
    }
    const timer = setTimeout(async () => {
      setDriveSyncing(true);
      try {
        const res = await syncWithGoogleDrive({ interactive: false });
        if (res?.state) setState(res.state);
      } catch {
        // Errors recorded in state.driveSync.lastError
      } finally {
        setDriveSyncing(false);
      }
    }, 3500);
    return () => clearTimeout(timer);
  }, [state?.driveSync?.enabled, state?.driveSync?.autoSync, state?.driveSync?.pendingChanges, state?.driveSync?.localUpdatedAt]);

  // Ordered intuitively: Home -> Daily Productivity -> Client CRM & Billing -> Operations & Security
  const navTabs = [
    { id: 'home', label: 'Home', icon: HomeIcon, count: null },
    { id: 'todos', label: 'To-Do', icon: CheckBoxIcon, count: (state?.todos || []).filter((t) => !t.done).length },
    {
      id: 'reminders',
      label: 'Reminders',
      icon: Bell,
      count: (state?.reminders || []).filter((r) => !r.done).length
    },
    { id: 'notes', label: 'Notes', icon: FileText, count: (state?.notes || []).length },
    { id: 'clients', label: 'Clients', icon: People, count: (state?.clients || []).length },
    { id: 'leads', label: 'Leads', icon: UserGroup, count: (state?.leads || []).length },
    { id: 'quotes', label: 'Quotations', icon: Files, count: (state?.quotes || []).length },
    { id: 'invoices', label: 'Invoices', icon: FileIcon, count: (state?.invoices || []).length },
    { id: 'expenses', label: 'Expenses', icon: Wallet, count: (state?.expenses || []).length },
    { id: 'templates', label: 'Emails', icon: Email, count: (state?.emailTemplates || []).length },
    { id: 'prompts', label: 'Prompts', icon: PromptIcon, count: (state?.prompts || []).length },
    { id: 'analytics', label: 'Analytics', icon: DataIcon, count: null },
    { id: 'vault', label: 'Vault', icon: Lock, count: null }
  ];

  return (
    <Provider background="layer-1" colorScheme={colorScheme} styles={style({ minHeight: 'screen' })}>
      {isPrivacyRoute ? (
        <PrivacyPolicyPage
          onBack={() => {
            window.history.pushState({}, '', '/');
            window.location.href = './';
          }}
        />
      ) : isTermsRoute ? (
        <TermsOfServicePage
          onBack={() => {
            window.history.pushState({}, '', '/');
            window.location.href = './';
          }}
        />
      ) : !state ? null : !state.onboardingCompleted ? (
        <Onboarding
          initialState={state || DEFAULT_STATE}
          onPreviewTheme={setPreviewThemeMode}
          showToast={showToast}
          onComplete={async (draft) => {
            setPreviewThemeMode(null);
            await handleReplaceState(draft);
          }}
        />
      ) : (
        <div className={style({ display: 'flex', flexDirection: 'column', minHeight: 'screen' })}>
          {/* Unified sticky top navigation stack: Top Navbar + Section Sub-Navbar */}
          <div
            className={style({
              position: 'sticky',
              top: 0,
              zIndex: 40,
              width: 'full',
              boxShadow: 'elevated'
            })}
          >
            <header
              className={`mobile-app-header ${style({
                width: 'full',
                backgroundColor: 'base',
                borderBottomWidth: 1,
                borderBottomStyle: 'solid',
                borderBottomColor: 'gray-300'
              })}`}
            >
              <div
                className={style({
                  width: 'full',
                  paddingX: { default: 12, sm: 24 },
                  paddingY: { default: 8, sm: 12 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: { default: 8, sm: 16 },
                  flexWrap: 'wrap'
                })}
              >
                {/* Left: Work Tab Brand + User mini card */}
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                  <button
                    type="button"
                    aria-label="Work Tab Home"
                    onClick={() => setActiveSection('home')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '4px 8px',
                      marginLeft: -8,
                      borderRadius: 8,
                      border: 'none',
                      background: 'transparent',
                      color: 'inherit',
                      cursor: 'pointer'
                    }}
                  >
                    <img
                      src="./assets/work-tab-logo.webp"
                      alt="Work Tab"
                      style={{ width: 28, height: 28, borderRadius: 7, objectFit: 'cover', display: 'block', flexShrink: 0 }}
                    />
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Work Tab</Text>
                  </button>

                  <ActionButton
                    size="M"
                    aria-label="Open profile card"
                    onPress={() => setModal({ type: 'profile' })}
                  >
                    {state.profile?.avatar?.type === 'upload' && state.profile?.avatar?.value ? (
                      <S2Avatar src={state.profile.avatar.value} alt={state.profile?.name || 'Profile'} />
                    ) : (() => {
                      const TopIcon =
                        (state.profile?.avatar?.type === 'preset' && PRESET_AVATAR_ICONS[state.profile.avatar.value]) ||
                        User;
                      return <TopIcon />;
                    })()}
                    <Text UNSAFE_className="mobile-profile-label">{state.profile?.name || 'Profile'}</Text>
                  </ActionButton>
                </div>

                {/* Center: Smart Search (permanently shown on desktop/tablet, toggleable drawer on mobile) */}
                <div className={`mobile-search-drawer ${mobileSearchOpen ? '' : 'is-collapsed'} topbar-search-wrap`}>
                  <TopbarSearch state={state} showToast={showToast} />
                </div>

                {/* Right: Desktop quick actions + Mobile compact app bar tools */}
                <div className={style({ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' })}>
                  <div className={`desktop-only-inline ${style({ display: 'flex', alignItems: 'center', gap: 8 })}`}>
                    <Button
                      variant="accent"
                      size="S"
                      onPress={() => {
                        downloadTextFile(`${safeName}.vcf`, buildVCardString(state, { compact: false }));
                        showToast('vCard (.vcf) downloaded!', 'positive');
                      }}
                    >
                      <Download />
                      <Text>Quick vCard</Text>
                    </Button>

                    <Button variant="secondary" size="S" onPress={() => setModal({ type: 'add-link' })}>
                      <Add />
                      <Text>Add Link</Text>
                    </Button>
                  </div>

                  <ActionButton
                    isQuiet={!mobileSearchOpen}
                    aria-label="Toggle mobile search"
                    UNSAFE_className="mobile-only-inline"
                    onPress={() => setMobileSearchOpen((v) => !v)}
                  >
                    <SearchIcon />
                  </ActionButton>

                  <ActionButton
                    isQuiet
                    aria-label="Toggle Light, Dark, or System theme"
                    onPress={async () => {
                      const nextMode = nextThemeMode(state.settings.themeMode);
                      await handleUpdateState((draft) => {
                        draft.settings.themeMode = nextMode;
                      });
                      const label =
                        nextMode === 'system' ? 'System Auto' : nextMode === 'dark' ? 'Spectrum Dark' : 'Spectrum Light';
                      showToast(`Theme: ${label}`);
                    }}
                  >
                    <Contrast />
                  </ActionButton>

                  {state.driveSync?.enabled ? (
                    <ActionButton
                      isQuiet
                      aria-label={
                        driveSyncing
                          ? 'Syncing with Google Drive'
                          : state.driveSync?.lastError
                          ? `Drive Sync error: ${state.driveSync.lastError}`
                          : state.driveSync?.pendingChanges
                          ? 'Google Drive changes pending — click to sync'
                          : 'Synced with Google Drive — click to sync now'
                      }
                      onPress={async () => {
                        if (driveSyncing) return;
                        if (state.driveSync?.lastError) {
                          setModal({ type: 'settings', tab: 'backup' });
                          return;
                        }
                        setDriveSyncing(true);
                        try {
                          const res = await syncWithGoogleDrive({ interactive: false });
                          if (res?.state) setState(res.state);
                          showToast('Synced with Google Drive!', 'positive');
                        } catch (err) {
                          showToast(err?.message || 'Drive sync needs reconnect in Settings.', 'negative');
                          setModal({ type: 'settings', tab: 'backup' });
                        } finally {
                          setDriveSyncing(false);
                        }
                      }}
                    >
                      {driveSyncing ? (
                        <CloudStateInProgress />
                      ) : state.driveSync?.lastError ? (
                        <CloudStateError />
                      ) : state.driveSync?.pendingChanges ? (
                        <CloudStatePending />
                      ) : (
                        <CloudStateOnline />
                      )}
                    </ActionButton>
                  ) : (
                    <ActionButton
                      isQuiet
                      aria-label="Connect Google Drive Sync"
                      onPress={() => setModal({ type: 'settings', tab: 'backup' })}
                    >
                      <CloudStateDisconnected />
                    </ActionButton>
                  )}

                  <ActionButton
                    isQuiet
                    aria-label="About Work Tab"
                    UNSAFE_className="mobile-only-inline"
                    onPress={() => setModal({ type: 'about' })}
                  >
                    <InfoCircle />
                  </ActionButton>

                  <ActionButton
                    isQuiet
                    aria-label="Open settings"
                    onPress={() => setModal({ type: 'settings', tab: 'profile' })}
                  >
                    <Settings />
                  </ActionButton>
                </div>
              </div>
            </header>

            {/* Second Sticky Bar: Desktop/Tablet Spectrum Section Tabs (hidden on <768px where Bottom Nav takes over) */}
            <nav
              aria-label="Workspace sections"
              className={`desktop-only-tabs nav-tabs-scroller ${style({
                width: 'full',
                backgroundColor: 'layer-1',
                borderBottomWidth: 1,
                borderBottomStyle: 'solid',
                borderBottomColor: 'gray-300',
                paddingX: { default: 12, sm: 24 },
                paddingTop: 4,
                overflowX: 'auto'
              })}`}
            >
              <Tabs
                aria-label="Workspace navigation tabs"
                density="compact"
                selectedKey={activeSection}
                onSelectionChange={(k) => setActiveSection(String(k))}
              >
                <TabList>
                  {navTabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <Tab key={tab.id} id={tab.id}>
                        <Icon />
                        <Text>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <span>{tab.label}</span>
                            {tab.count !== null && tab.count > 0 && (
                              <span className="nav-tab-count">{tab.count}</span>
                            )}
                          </span>
                        </Text>
                      </Tab>
                    );
                  })}
                </TabList>
              </Tabs>
            </nav>
          </div>

          <main
            className={`mobile-main-pad ${style({
              width: 'full',
              maxWidth: '[1680px]',
              marginX: 'auto',
              padding: { default: 12, sm: 24 },
              paddingBottom: 80,
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            })}`}
          >
            <section
              aria-label="Workspace grid"
              className={style({
                display: 'grid',
                gridTemplateColumns: '[repeat(12, minmax(0, 1fr))]',
                gap: 16,
                alignItems: 'stretch'
              })}
            >
              {activeSection === 'home' && (
                <HomeDashboard
                  state={state}
                  onUpdateState={handleUpdateState}
                  onNavigate={setActiveSection}
                  onOpenQuickAdd={(quickType) => setModal({ type: 'quick-add', quickType })}
                  onOpenAddLink={() => setModal({ type: 'add-link' })}
                  onOpenEditProfile={() => setModal({ type: 'settings', tab: 'profile' })}
                  onOpenEditBiz={() => setModal({ type: 'biz-info' })}
                  onOpenFullProfile={() => setModal({ type: 'profile' })}
                  onOpenCardStudio={(cardType = 'business') => setModal({ type: 'studio', cardType })}
                  onOpenLeadDetail={(leadId) => setModal({ type: 'lead-detail', leadId })}
                  showToast={showToast}
                />
              )}

              {activeSection === 'clients' && (
                <ClientsWidget
                  state={state}
                  onUpdateState={handleUpdateState}
                  onCreateDocForClient={(cli, type = 'invoice') => {
                    setPrefillClient(cli);
                    setActiveSection(type === 'quote' ? 'quotes' : 'invoices');
                  }}
                  showToast={showToast}
                />
              )}

              {activeSection === 'leads' && (
                <LeadsWidget
                  state={state}
                  onUpdateState={handleUpdateState}
                  onOpenServiceSettings={() => setModal({ type: 'settings', tab: 'services' })}
                  onOpenLeadDetail={(leadId) => setModal({ type: 'lead-detail', leadId })}
                  showToast={showToast}
                  fullPage
                />
              )}

              {activeSection === 'invoices' && (
                <BillingWidget
                  state={state}
                  docType="invoice"
                  prefillClient={prefillClient}
                  onClearPrefillClient={() => setPrefillClient(null)}
                  onUpdateState={handleUpdateState}
                  onNavigateSection={setActiveSection}
                  showToast={showToast}
                />
              )}

              {activeSection === 'quotes' && (
                <BillingWidget
                  state={state}
                  docType="quote"
                  prefillClient={prefillClient}
                  onClearPrefillClient={() => setPrefillClient(null)}
                  onUpdateState={handleUpdateState}
                  onNavigateSection={setActiveSection}
                  showToast={showToast}
                />
              )}

              {activeSection === 'expenses' && (
                <ExpensesWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} />
              )}

              {activeSection === 'templates' && (
                <EmailTemplatesWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} />
              )}

              {activeSection === 'prompts' && (
                <PromptsWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} />
              )}

              {activeSection === 'analytics' && (
                <AnalyticsWidget state={state} onNavigate={setActiveSection} />
              )}

              {activeSection === 'vault' && (
                <VaultWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} />
              )}

              {activeSection === 'todos' && (
                <TodosWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} fullPage />
              )}

              {activeSection === 'reminders' && (
                <RemindersWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} fullPage />
              )}

              {activeSection === 'notes' && (
                <NotesWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} fullPage />
              )}
            </section>
          </main>
        </div>
      )}

      <ProfileCardModal
        isOpen={modal?.type === 'profile'}
        state={state || DEFAULT_STATE}
        onClose={() => setModal(null)}
        onOpenSettings={(tab = 'profile') => setModal({ type: 'settings', tab })}
        onOpenCardStudio={() => setModal({ type: 'studio', cardType: 'personal' })}
        onOpenBizVault={() => setModal({ type: 'add-link' })}
      />

      <SettingsModal
        isOpen={modal?.type === 'settings'}
        state={state || DEFAULT_STATE}
        initialTab={modal?.tab || 'profile'}
        onClose={() => setModal(null)}
        onUpdateState={handleUpdateState}
        onReplaceState={handleReplaceState}
        onResetAll={handleResetAll}
        onRerunOnboarding={() =>
          handleUpdateState((draft) => {
            draft.onboardingCompleted = false;
          })
        }
        onOpenBizVault={() => setModal({ type: 'biz-info' })}
        onOpenCardStudio={() => setModal({ type: 'studio', cardType: 'business' })}
        showToast={showToast}
      />

      <BusinessVaultModal
        isOpen={modal?.type === 'biz-info'}
        state={state || DEFAULT_STATE}
        onClose={() => setModal(null)}
        onUpdateState={handleUpdateState}
        onOpenAddLink={() => setModal({ type: 'add-link' })}
        onOpenCardStudio={() => setModal({ type: 'studio', cardType: 'business' })}
        showToast={showToast}
      />

      <AddLinkModal
        isOpen={modal?.type === 'add-link'}
        state={state || DEFAULT_STATE}
        onClose={() => setModal(null)}
        onUpdateState={handleUpdateState}
        showToast={showToast}
      />

      <CardStudioModal
        isOpen={modal?.type === 'studio'}
        state={state || DEFAULT_STATE}
        initialCardType={modal?.cardType || 'business'}
        onClose={() => setModal(null)}
        onUpdateState={handleUpdateState}
        onOpenBizVault={() => setModal({ type: 'biz-info' })}
        onOpenProfileSettings={() => setModal({ type: 'settings', tab: 'profile' })}
        showToast={showToast}
      />

      <LeadDetailModal
        isOpen={modal?.type === 'lead-detail'}
        state={state || DEFAULT_STATE}
        leadId={modal?.leadId || null}
        onClose={() => setModal(null)}
        onUpdateState={handleUpdateState}
        showToast={showToast}
      />

      <QuickAddModal
        isOpen={modal?.type === 'quick-add'}
        quickType={modal?.quickType || null}
        state={state || DEFAULT_STATE}
        onClose={() => setModal(null)}
        onUpdateState={handleUpdateState}
        showToast={showToast}
      />

      <AboutAgencyModal
        isOpen={modal?.type === 'about'}
        onClose={() => setModal(null)}
        showToast={showToast}
      />

      {/* Floating Info Trigger for Desktop; mobile opens About from Top Bar or More sheet */}
      {state?.onboardingCompleted && (
        <div
          className={`desktop-only-fab ${style({
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 35
          })}`}
        >
          <Button
            variant="secondary"
            size="M"
            aria-label="About Rutava Solutions and Hire Us"
            onPress={() => setModal({ type: 'about' })}
            UNSAFE_style={{
              width: 44,
              height: 44,
              borderRadius: '9999px',
              padding: 0,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)'
            }}
          >
            <InfoCircle />
          </Button>
        </div>
      )}

      {/* Native Mobile Bottom Navigation Bar (< 768px) */}
      {state?.onboardingCompleted && (
        <MobileBottomNav
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          isDarkTheme={isDarkTheme}
          counts={{
            todos: (state?.todos || []).filter((t) => !t.done).length,
            reminders: (state?.reminders || []).filter((r) => !r.done).length,
            notes: (state?.notes || []).length,
            clients: (state?.clients || []).length,
            leads: (state?.leads || []).length,
            quotes: (state?.quotes || []).length,
            invoices: (state?.invoices || []).length,
            expenses: (state?.expenses || []).length,
            templates: (state?.emailTemplates || []).length,
            prompts: (state?.prompts || []).length
          }}
          onOpenCardStudio={() => setModal({ type: 'studio', cardType: 'business' })}
          onDownloadVCard={() => {
            downloadTextFile(`${safeName}.vcf`, buildVCardString(state, { compact: false }));
            showToast('vCard (.vcf) downloaded!', 'positive');
          }}
          onOpenAddLink={() => setModal({ type: 'add-link' })}
          onOpenAbout={() => setModal({ type: 'about' })}
        />
      )}

      <ToastContainer placement="bottom" />
    </Provider>
  );
}
