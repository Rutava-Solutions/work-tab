import React, { useCallback, useEffect, useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Divider,
  Provider,
  Text,
  ToastContainer,
  ToastQueue
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Bell from '@react-spectrum/s2/icons/Bell';
import CalendarAdd from '@react-spectrum/s2/icons/CalendarAdd';
import CheckBoxIcon from '@react-spectrum/s2/icons/CheckBox';
import Checkmark from '@react-spectrum/s2/icons/Checkmark';
import ColorHarmony from '@react-spectrum/s2/icons/ColorHarmony';
import Contrast from '@react-spectrum/s2/icons/Contrast';
import Copy from '@react-spectrum/s2/icons/Copy';
import DataIcon from '@react-spectrum/s2/icons/Data';
import Download from '@react-spectrum/s2/icons/Download';
import Email from '@react-spectrum/s2/icons/Email';
import FileIcon from '@react-spectrum/s2/icons/File';
import FileText from '@react-spectrum/s2/icons/FileText';
import Files from '@react-spectrum/s2/icons/Files';
import HomeIcon from '@react-spectrum/s2/icons/Home';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import Lock from '@react-spectrum/s2/icons/Lock';
import OpenIn from '@react-spectrum/s2/icons/OpenIn';
import People from '@react-spectrum/s2/icons/People';
import PromptIcon from '@react-spectrum/s2/icons/Prompt';
import Share from '@react-spectrum/s2/icons/Share';
import UserAdd from '@react-spectrum/s2/icons/UserAdd';
import UserGroup from '@react-spectrum/s2/icons/UserGroup';
import Wallet from '@react-spectrum/s2/icons/Wallet';
import { AddLinkModal } from './AddLinkModal.jsx';
import { QuickAddModal } from './QuickAddModal.jsx';
import { loadState, subscribeStateChanges, updateState } from '../utils/storage.js';
import {
  UI_THEMES,
  applyDocumentTheme,
  getS2ColorScheme,
  nextThemeMode,
  nextUiTheme,
  resolveIsDark
} from '../utils/theme.js';
import { buildShareBlurb, buildVCardString, downloadTextFile } from '../utils/vcard.js';

async function focusOrOpenWorkTab(sectionId) {
  if (typeof chrome !== 'undefined' && chrome.tabs?.query && chrome.runtime?.getURL) {
    try {
      const extIndexUrl = chrome.runtime.getURL('index.html');
      const tabs = await chrome.tabs.query({});
      const existing = tabs.find(
        (t) => t.url === 'chrome://newtab/' || (t.url && t.url.startsWith(extIndexUrl))
      );
      if (existing?.id) {
        await chrome.tabs.update(existing.id, { active: true });
        if (existing.windowId) {
          await chrome.windows?.update?.(existing.windowId, { focused: true });
        }
        return;
      }
      await chrome.tabs.create({ url: 'chrome://newtab' });
      return;
    } catch (_) {
      // Fallback below
    }
  }
  window.open(`./index.html?section=${encodeURIComponent(sectionId)}`, '_blank', 'noopener');
}

export function SidePanelApp() {
  const [state, setState] = useState(null);
  const [quickType, setQuickType] = useState(null);
  const [addLinkOpen, setAddLinkOpen] = useState(false);

  const showToast = useCallback((message, variant = 'neutral') => {
    if (variant === 'positive') ToastQueue.positive(message, { timeout: 2400 });
    else if (variant === 'negative') ToastQueue.negative(message, { timeout: 2800 });
    else if (variant === 'info') ToastQueue.info(message, { timeout: 2400 });
    else ToastQueue.neutral(message, { timeout: 2400 });
  }, []);

  useEffect(() => {
    let mounted = true;
    loadState().then((loaded) => {
      if (mounted) setState(loaded);
    });
    const unsub = subscribeStateChanges((next) => setState(next));
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const handleUpdateState = useCallback(async (updater) => {
    const next = await updateState(updater);
    setState(next);
    return next;
  }, []);

  const openSection = useCallback(
    async (sectionId) => {
      await handleUpdateState((draft) => {
        draft.settings.activeSection = sectionId;
      });
      await focusOrOpenWorkTab(sectionId);
    },
    [handleUpdateState]
  );

  const activeThemeMode = state?.settings?.themeMode || 'system';
  const colorScheme = getS2ColorScheme(activeThemeMode);
  const isDarkTheme = resolveIsDark(activeThemeMode);
  const activeUiTheme = state?.settings?.uiTheme || 'stock';
  const safeName = (state?.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  useEffect(() => {
    applyDocumentTheme(activeUiTheme, isDarkTheme);
  }, [activeUiTheme, isDarkTheme]);

  const todos = state?.todos || [];
  const activeTodos = todos.filter((t) => !t.done);
  const reminders = state?.reminders || [];
  const dueReminders = reminders.filter((r) => !r.done);
  const notes = state?.notes || [];
  const leads = state?.leads || [];
  const quotes = state?.quotes || [];
  const invoices = state?.invoices || [];
  const prompts = state?.prompts || [];

  const sectionShortcuts = [
    { id: 'home', label: 'Home', icon: HomeIcon, count: null },
    { id: 'todos', label: 'To-Do', icon: CheckBoxIcon, count: activeTodos.length },
    { id: 'reminders', label: 'Reminders', icon: Bell, count: dueReminders.length },
    { id: 'notes', label: 'Notes', icon: FileText, count: notes.length },
    { id: 'clients', label: 'Clients', icon: People, count: (state?.clients || []).length },
    { id: 'leads', label: 'Leads', icon: UserGroup, count: leads.length },
    { id: 'quotes', label: 'Quotations', icon: Files, count: quotes.length },
    { id: 'invoices', label: 'Invoices', icon: FileIcon, count: invoices.length },
    { id: 'expenses', label: 'Expenses', icon: Wallet, count: (state?.expenses || []).length },
    { id: 'templates', label: 'Emails', icon: Email, count: (state?.emailTemplates || []).length },
    { id: 'prompts', label: 'Prompts', icon: PromptIcon, count: prompts.length },
    { id: 'analytics', label: 'Analytics', icon: DataIcon, count: null },
    { id: 'vault', label: 'Vault', icon: Lock, count: null }
  ];

  const quickActions = [
    { id: 'lead', label: 'Lead', icon: UserAdd, variant: 'accent', onPress: () => setQuickType('lead') },
    { id: 'todo', label: 'To-Do', icon: CheckBoxIcon, variant: 'secondary', onPress: () => setQuickType('todo') },
    { id: 'reminder', label: 'Reminder', icon: CalendarAdd, variant: 'secondary', onPress: () => setQuickType('reminder') },
    { id: 'note', label: 'Note', icon: FileText, variant: 'secondary', onPress: () => setQuickType('note') },
    { id: 'prompt', label: 'Prompt', icon: PromptIcon, variant: 'secondary', onPress: () => setQuickType('prompt') },
    { id: 'link', label: 'Link', icon: LinkIcon, variant: 'secondary', onPress: () => setAddLinkOpen(true) },
    { id: 'quote', label: 'Quote', icon: Files, variant: 'secondary', onPress: () => openSection('quotes') },
    { id: 'invoice', label: 'Invoice', icon: FileIcon, variant: 'secondary', onPress: () => openSection('invoices') }
  ];

  return (
    <Provider background="layer-1" colorScheme={colorScheme} styles={style({ minHeight: 'screen' })}>
      {!state ? null : (
        <div
          className={style({
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          })}
        >
          {/* Compact Sticky Header */}
          <header
            aria-label="Work Tab Side Panel header"
            className={`wt-sidepanel-card ${style({
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: 12,
              borderRadius: 'xl',
              backgroundColor: 'layer-2',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'gray-200'
            })}`}
          >
            <div className={style({ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 })}>
              <img
                src="./assets/work-tab-logo.webp"
                alt="Work Tab"
                style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', flexShrink: 0, display: 'block' }}
              />
              <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>Work Tab</Text>
                <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
                  {state.profile?.name || 'Quick Workspace'}
                </Text>
              </div>
            </div>

            <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
              <ActionButton
                isQuiet
                size="S"
                aria-label="Switch design theme style"
                onPress={async () => {
                  const nextStyle = nextUiTheme(activeUiTheme);
                  await handleUpdateState((draft) => {
                    draft.settings.uiTheme = nextStyle;
                  });
                  const meta = UI_THEMES.find((t) => t.id === nextStyle);
                  showToast(`Design Theme: ${meta?.label || nextStyle}`);
                }}
              >
                <ColorHarmony />
              </ActionButton>
              <ActionButton
                isQuiet
                size="S"
                aria-label="Cycle theme mode"
                onPress={() =>
                  handleUpdateState((draft) => {
                    draft.settings.themeMode = nextThemeMode(draft.settings.themeMode);
                  })
                }
              >
                <Contrast />
              </ActionButton>
              <ActionButton
                size="S"
                aria-label="Open full Work Tab dashboard"
                onPress={() => openSection('home')}
              >
                <OpenIn />
                <Text>Open</Text>
              </ActionButton>
            </div>
          </header>

          {/* Quick Actions */}
          <section
            aria-label="Side panel quick actions"
            className={`wt-sidepanel-card ${style({
              padding: 16,
              borderRadius: 'xl',
              backgroundColor: 'layer-2',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'gray-200',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            })}`}
          >
            <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Quick Actions</Text>
              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>Instant Create &amp; Share</Text>
            </div>

            <div
              className={style({
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: 12
              })}
            >
              {quickActions.map((act) => {
                const Icon = act.icon;
                return (
                  <div
                    key={act.id}
                    className={style({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 })}
                  >
                    <Button
                      variant={act.variant}
                      size="M"
                      aria-label={`Quick add ${act.label}`}
                      onPress={act.onPress}
                      UNSAFE_style={{ width: 44, height: 44, borderRadius: '9999px', padding: 0 }}
                    >
                      <Icon />
                    </Button>
                    <Text styles={style({ font: 'body-xs', fontWeight: 'medium' })}>{act.label}</Text>
                  </div>
                );
              })}
            </div>

            <Divider size="S" />

            <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
              <Button
                variant="accent"
                size="S"
                onPress={() => {
                  downloadTextFile(`${safeName}.vcf`, buildVCardString(state, { compact: false }));
                  showToast('vCard (.vcf) downloaded!', 'positive');
                }}
              >
                <Download />
                <Text>Save .vcf</Text>
              </Button>
              <ActionButton
                size="S"
                onPress={() => {
                  navigator.clipboard?.writeText(buildVCardString(state, { compact: false }));
                  showToast('vCard copied!', 'positive');
                }}
              >
                <Copy />
                <Text>Copy vCard</Text>
              </ActionButton>
              <ActionButton
                size="S"
                onPress={() => {
                  navigator.clipboard?.writeText(buildShareBlurb(state));
                  showToast('Share Kit copied!', 'positive');
                }}
              >
                <Share />
                <Text>Share Kit</Text>
              </ActionButton>
            </div>
          </section>

          {/* Section Shortcuts */}
          <nav
            aria-label="Side panel section shortcuts"
            className={`wt-sidepanel-card ${style({
              padding: 16,
              borderRadius: 'xl',
              backgroundColor: 'layer-2',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'gray-200',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            })}`}
          >
            <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' })}>
              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Sections</Text>
              <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>Jump to Workspace</Text>
            </div>

            <div
              className={style({
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8
              })}
            >
              {sectionShortcuts.map((sec) => {
                const Icon = sec.icon;
                const isActive = (state.settings?.activeSection || 'home') === sec.id;
                return (
                  <Button
                    key={sec.id}
                    variant={isActive ? 'accent' : 'secondary'}
                    size="S"
                    aria-label={`Open ${sec.label} section`}
                    onPress={() => openSection(sec.id)}
                    UNSAFE_style={{ justifyContent: 'space-between', width: '100%' }}
                  >
                    <Icon />
                    <Text>{sec.label}</Text>
                    {sec.count !== null && sec.count > 0 && (
                      <span className="nav-tab-count">{sec.count}</span>
                    )}
                  </Button>
                );
              })}
            </div>
          </nav>

          {/* Up Next: Quick Interactive Tasks & Reminders */}
          <section
            aria-label="Up next tasks and reminders"
            className={`wt-sidepanel-card ${style({
              padding: 16,
              borderRadius: 'xl',
              backgroundColor: 'layer-2',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'gray-200',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            })}`}
          >
            <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' })}>
              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Up Next</Text>
              <Badge variant="neutral" fillStyle="subtle" size="S">
                {activeTodos.length} tasks · {dueReminders.length} due
              </Badge>
            </div>

            {activeTodos.length === 0 && dueReminders.length === 0 ? (
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                All caught up! Use Quick Actions above to add a task or reminder.
              </Text>
            ) : (
              <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                {activeTodos.slice(0, 5).map((todo) => (
                  <div
                    key={todo.id}
                    className={style({
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      paddingX: 12,
                      paddingY: 8,
                      borderRadius: 'lg',
                      backgroundColor: 'layer-1'
                    })}
                  >
                    <Checkbox
                      isSelected={Boolean(todo.done)}
                      onChange={async (checked) => {
                        await handleUpdateState((draft) => {
                          const target = draft.todos.find((x) => x.id === todo.id);
                          if (target) target.done = checked;
                        });
                        if (checked) showToast('Task completed!', 'positive');
                      }}
                    >
                      {todo.text}
                    </Checkbox>
                  </div>
                ))}

                {dueReminders.slice(0, 4).map((rem) => (
                  <div
                    key={rem.id}
                    className={style({
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      paddingX: 12,
                      paddingY: 8,
                      borderRadius: 'lg',
                      backgroundColor: 'layer-1'
                    })}
                  >
                    <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                      <Bell />
                      <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                        <Text styles={style({ font: 'body-sm', fontWeight: 'medium', truncate: true })}>
                          {rem.title}
                        </Text>
                        <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                          {new Date(rem.dueAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </Text>
                      </div>
                    </div>
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Complete reminder ${rem.title}`}
                      onPress={async () => {
                        await handleUpdateState((draft) => {
                          const target = draft.reminders.find((x) => x.id === rem.id);
                          if (target) target.done = true;
                        });
                        showToast('Reminder completed!', 'positive');
                      }}
                    >
                      <Checkmark />
                    </ActionButton>
                  </div>
                ))}
              </div>
            )}
          </section>

          <QuickAddModal
            isOpen={Boolean(quickType)}
            quickType={quickType}
            state={state}
            onClose={() => setQuickType(null)}
            onUpdateState={handleUpdateState}
            showToast={showToast}
          />

          <AddLinkModal
            isOpen={addLinkOpen}
            state={state}
            onClose={() => setAddLinkOpen(false)}
            onUpdateState={handleUpdateState}
            showToast={showToast}
          />
        </div>
      )}
      <ToastContainer />
    </Provider>
  );
}
