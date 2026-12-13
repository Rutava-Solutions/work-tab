import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  Button,
  Provider,
  Tab,
  TabList,
  Tabs,
  Text,
  ToastContainer,
  ToastQueue
} from './ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Calendar as CalendarIcon,
  CheckBox as CheckBoxIcon,
  CloudStateDisconnected,
  CloudStateError,
  CloudStateInProgress,
  CloudStateOnline,
  CloudStatePending,
  Contrast,
  Data as DataIcon,
  Download,
  Email,
  File as FileIcon,
  FileText,
  Files,
  Home as HomeIcon,
  InfoCircle,
  Lock,
  People,
  Prompt as PromptIcon,
  Search as SearchIcon,
  Settings,
  Tag,
  UserGroup,
  ViewGrid,
  Wallet
} from './ui/icons.jsx';
import { AboutAgencyModal } from './components/AboutAgencyModal.jsx';
import { AddLinkModal } from './components/AddLinkModal.jsx';
import { Avatar } from './components/Avatar.jsx';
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
import { getS2ColorScheme, nextThemeMode, applyDocumentTheme, resolveIsDark, normalizeUiTheme } from './utils/theme.js';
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
import { RemindersWidget, fireForegroundReminderAlert } from './widgets/RemindersWidget.jsx';
import { TaxonomyWidget } from './widgets/TaxonomyWidget.jsx';
import { TodosWidget } from './widgets/TodosWidget.jsx';
import { VaultWidget } from './widgets/VaultWidget.jsx';

export function App() {
  const [state, setState] = useState(null);
  const [previewThemeMode, setPreviewThemeMode] = useState(null);
  const [modal, setModal] = useState(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [prefillClient, setPrefillClient] = useState(null);
  const [driveSyncing, setDriveSyncing] = useState(false);
  const topbarRef = useRef(null);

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
        'taxonomy',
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
  const activeUiTheme = normalizeUiTheme(state?.settings?.uiTheme);
  const safeName = (state?.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const activeSection = state?.settings?.activeSection || 'home';
  const menuMode = state?.settings?.menuMode === 'sidebar' ? 'sidebar' : 'horizontal';

  const normalizedPath =
    typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : '';
  const isPrivacyRoute = normalizedPath === '/privacy_policy';
  const isTermsRoute = normalizedPath === '/terms_of_service';

  useEffect(() => {
    applyDocumentTheme(activeUiTheme, isDarkTheme);
  }, [activeUiTheme, isDarkTheme]);

  useEffect(() => {
    const el = topbarRef.current;
    if (!el || typeof document === 'undefined') return;
    const syncHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) document.documentElement.style.setProperty('--wt-topbar-height', `${h}px`);
    };
    syncHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', syncHeight);
    return () => window.removeEventListener('resize', syncHeight);
  }, [state?.onboardingCompleted, activeUiTheme, mobileSearchOpen, menuMode]);

  // Foreground due-reminder watcher so open Work Tab alerts reliably even if background sweep lags
  useEffect(() => {
    if (!state?.onboardingCompleted) return;
    const checkDue = () => {
      const now = Date.now();
      const dueList = (state.reminders || []).filter((r) => !r.done && !r.notified && r.dueAt <= now);
      if (dueList.length === 0) return;
      const dueIds = new Set(dueList.map((r) => r.id));
      for (const r of dueList) {
        showToast(`Reminder due: ${r.title}`, 'info');
        fireForegroundReminderAlert(r).catch(() => {});
      }
      handleUpdateState(
        (draft) => {
          for (const item of draft.reminders || []) {
            if (dueIds.has(item.id)) item.notified = true;
          }
        },
        { markDirty: false, trackDeletions: false }
      );
    };
    checkDue();
    const timer = setInterval(checkDue, 10000);
    return () => clearInterval(timer);
  }, [state?.onboardingCompleted, state?.reminders, handleUpdateState, showToast]);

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
      label: 'Calendar',
      icon: CalendarIcon,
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
    { id: 'taxonomy', label: 'Taxonomy', icon: Tag, count: (state?.services || []).length },
    { id: 'analytics', label: 'Analytics', icon: DataIcon, count: null },
    { id: 'vault', label: 'Vault', icon: Lock, count: null }
  ];

  return (
    <Provider uiTheme={activeUiTheme} background="layer-1" colorScheme={colorScheme} styles={style({ minHeight: 'screen' })}>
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
            ref={topbarRef}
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
                <div className={style({ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flexShrink: 0 })}>
                  <button
                    type="button"
                    aria-label="Work Tab Home"
                    onClick={() => setActiveSection('home')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '4px 6px 4px 0',
                      borderRadius: 8,
                      border: 'none',
                      background: 'transparent',
                      color: 'inherit',
                      cursor: 'pointer',
                      flexShrink: 0,
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <img
                      src="./assets/work-tab-logo.webp"
                      alt="Work Tab"
                      style={{ width: 28, height: 28, borderRadius: 7, objectFit: 'cover', display: 'block', flexShrink: 0 }}
                    />
                    <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Work Tab</Text>
                  </button>

                  <div
                    aria-hidden="true"
                    className="mobile-hide-divider"
                    style={{
                      width: 1,
                      height: 20,
                      backgroundColor: 'currentColor',
                      opacity: 0.16,
                      flexShrink: 0
                    }}
                  />

                  <ActionButton
                    size="M"
                    aria-label="Open profile card"
                    onPress={() => setModal({ type: 'profile' })}
                    UNSAFE_style={{
                      paddingInline: '6px 12px',
                      height: 34,
                      borderRadius: 9999,
                      minWidth: 0,
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        flexWrap: 'nowrap',
                        gap: 8,
                        whiteSpace: 'nowrap',
                        lineHeight: 1
                      }}
                    >
                      <Avatar profile={state.profile} size={22} />
                      <span
                        className="mobile-profile-label"
                        style={{
                          maxWidth: 140,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 600,
                          fontSize: 13
                        }}
                      >
                        {state.profile?.name || 'Profile'}
                      </span>
                    </span>
                  </ActionButton>
                </div>

                {/* Center: Smart Search (permanently shown on desktop/tablet, toggleable drawer on mobile) */}
                <div className={`mobile-search-drawer ${mobileSearchOpen ? '' : 'is-collapsed'} topbar-search-wrap topbar-search-shell`}>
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
                          setModal({ type: 'settings', tab: 'cloud-sync' });
                          return;
                        }
                        setDriveSyncing(true);
                        try {
                          const res = await syncWithGoogleDrive({ interactive: false });
                          if (res?.state) setState(res.state);
                          showToast('Synced with Google Drive!', 'positive');
                        } catch (err) {
                          showToast(err?.message || 'Drive sync needs reconnect in Settings.', 'negative');
                          setModal({ type: 'settings', tab: 'cloud-sync' });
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
                      onPress={() => setModal({ type: 'settings', tab: 'cloud-sync' })}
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

            {/* Second Sticky Bar: Desktop/Tablet Horizontal Section Tabs (hidden in Sidebar Mode or on <768px) */}
            {menuMode === 'horizontal' && (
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
            )}
          </div>

          <div className={`wt-workspace-body ${menuMode === 'sidebar' ? 'is-sidebar' : ''}`}>
            {menuMode === 'sidebar' && (
              <aside aria-label="Workspace sidebar" className="desktop-only-sidebar wt-sticky-sidebar">
                <nav aria-label="Workspace sections" className="wt-sticky-sidebar-nav">
                  {navTabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeSection === tab.id;
                    return (
                      <ActionButton
                        key={tab.id}
                        isQuiet={!active}
                        aria-current={active ? 'page' : undefined}
                        styles={style({ width: 'full' })}
                        UNSAFE_className="wt-sidebar-nav-btn"
                        UNSAFE_style={{ justifyContent: 'flex-start' }}
                        onPress={() => setActiveSection(tab.id)}
                      >
                        <Icon />
                        <Text
                          UNSAFE_style={{
                            flex: 1,
                            minWidth: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8
                          }}
                        >
                          <span className="wt-sidebar-nav-label">{tab.label}</span>
                          {tab.count !== null && tab.count > 0 && (
                            <span className="nav-tab-count">{tab.count}</span>
                          )}
                        </Text>
                      </ActionButton>
                    );
                  })}
                </nav>

                <div className="wt-sticky-sidebar-footer">
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label="Switch to Horizontal Menu"
                    styles={style({ width: 'full' })}
                    UNSAFE_className="wt-sidebar-nav-btn"
                    UNSAFE_style={{ justifyContent: 'flex-start', opacity: 0.78 }}
                    onPress={async () => {
                      await handleUpdateState((draft) => {
                        draft.settings.menuMode = 'horizontal';
                      });
                      showToast('Switched to Horizontal Menu', 'positive');
                    }}
                  >
                    <ViewGrid />
                    <Text UNSAFE_style={{ fontSize: 12 }}>Horizontal Menu</Text>
                  </ActionButton>
                </div>
              </aside>
            )}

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
                  onOpenServiceSettings={() => setActiveSection('taxonomy')}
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

              {activeSection === 'taxonomy' && (
                <TaxonomyWidget state={state} onUpdateState={handleUpdateState} showToast={showToast} />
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
        onTabChange={(tab) => setModal((m) => (m?.type === 'settings' ? { ...m, tab } : m))}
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
            prompts: (state?.prompts || []).length,
            services: (state?.services || []).length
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
