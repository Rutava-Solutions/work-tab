import React, { useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Footer,
  Heading,
  Text
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Apps from '@react-spectrum/s2/icons/Apps';
import Bell from '@react-spectrum/s2/icons/Bell';
import CheckBoxIcon from '@react-spectrum/s2/icons/CheckBox';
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
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import UserGroup from '@react-spectrum/s2/icons/UserGroup';
import Wallet from '@react-spectrum/s2/icons/Wallet';

/**
 * Native-style mobile bottom tab bar (< 768px) with 5 thumb-friendly targets
 * and a "More" sheet giving 1-tap access to secondary workspaces and quick tools.
 */
export function MobileBottomNav({
  activeSection,
  onSelectSection,
  counts,
  isDarkTheme,
  onOpenCardStudio,
  onDownloadVCard,
  onOpenAddLink,
  onOpenAbout
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  const isMoreSection = ['reminders', 'notes', 'quotes', 'clients', 'expenses', 'templates', 'prompts', 'analytics', 'vault'].includes(activeSection);
  const moreBadgeCount = (counts.reminders || 0);

  const primaryItems = [
    { id: 'home', label: 'Home', icon: HomeIcon, badge: null },
    { id: 'todos', label: 'To-Do', icon: CheckBoxIcon, badge: counts.todos },
    { id: 'leads', label: 'Leads', icon: UserGroup, badge: counts.leads },
    { id: 'invoices', label: 'Invoices', icon: FileIcon, badge: counts.invoices },
    { id: 'more', label: 'More', icon: Apps, badge: moreBadgeCount, isMore: true }
  ];

  const secondarySections = [
    { id: 'clients', label: 'Clients', sub: 'Directory & comms logs', icon: People, count: counts.clients || 0 },
    { id: 'reminders', label: 'Reminders', sub: 'Alarms, meetings & GCal', icon: Bell, count: counts.reminders || 0 },
    { id: 'notes', label: 'Notes & Scratchpad', sub: 'Pinned ideas & snippets', icon: FileText, count: counts.notes || 0 },
    { id: 'quotes', label: 'Quotations', sub: 'Client estimates & proposals', icon: Files, count: counts.quotes || 0 },
    { id: 'expenses', label: 'Expenses', sub: 'Costs, tools & payouts', icon: Wallet, count: counts.expenses || 0 },
    { id: 'templates', label: 'Email Templates', sub: 'Reusable outreach copy', icon: Email, count: counts.templates || 0 },
    { id: 'prompts', label: 'Prompt Library', sub: 'Saved AI prompts & categories', icon: PromptIcon, count: counts.prompts || 0 },
    { id: 'analytics', label: 'Analytics', sub: 'Revenue, profit & pending', icon: DataIcon, count: 0 },
    { id: 'vault', label: 'Credential Vault', sub: 'PIN-encrypted secrets', icon: Lock, count: 0 }
  ];

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className={`mobile-bottom-nav ${isDarkTheme ? 'mobile-surface-dark' : 'mobile-surface-light'}`}
      >
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.isMore ? isMoreSection || moreOpen : activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`mobile-bottom-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => {
                if (item.isMore) {
                  setMoreOpen(true);
                } else {
                  setMoreOpen(false);
                  onSelectSection(item.id);
                }
              }}
            >
              <span className="mobile-bottom-pill">
                <Icon />
                {item.badge !== null && item.badge > 0 && (
                  <span className="mobile-bottom-badge">{item.badge > 99 ? '99+' : item.badge}</span>
                )}
              </span>
              <span className="mobile-bottom-label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <DialogContainer onDismiss={() => setMoreOpen(false)}>
        {moreOpen && (
          <Dialog size="S" isDismissible>
            <Heading>More Sections &amp; Actions</Heading>
            <Content>
              <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
                <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                  <Text styles={style({ font: 'detail', color: 'neutral-subdued', fontWeight: 'bold' })}>
                    Workspaces
                  </Text>
                  {secondarySections.map((sec) => {
                    const Icon = sec.icon;
                    const active = activeSection === sec.id;
                    return (
                      <ActionButton
                        key={sec.id}
                        isQuiet={!active}
                        size="L"
                        styles={style({ width: 'full' })}
                        UNSAFE_style={{ justifyContent: 'space-between', minHeight: 48 }}
                        onPress={() => {
                          setMoreOpen(false);
                          onSelectSection(sec.id);
                        }}
                      >
                        <div className={style({ display: 'flex', alignItems: 'center', gap: 12 })}>
                          <Icon />
                          <div className={style({ display: 'flex', flexDirection: 'column', alignItems: 'start' })}>
                            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{sec.label}</Text>
                            <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>{sec.sub}</Text>
                          </div>
                        </div>
                        {sec.count > 0 && (
                          <Badge variant={active ? 'accent' : 'neutral'} fillStyle="subtle" size="S">
                            {sec.count}
                          </Badge>
                        )}
                      </ActionButton>
                    );
                  })}
                </div>

                <Divider size="S" />

                <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                  <Text styles={style({ font: 'detail', color: 'neutral-subdued', fontWeight: 'bold' })}>
                    Quick Actions
                  </Text>
                  <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 })}>
                    <Button
                      variant="accent"
                      size="M"
                      onPress={() => {
                        setMoreOpen(false);
                        onDownloadVCard();
                      }}
                    >
                      <Download />
                      <Text>Quick vCard</Text>
                    </Button>
                    <Button
                      variant="secondary"
                      size="M"
                      onPress={() => {
                        setMoreOpen(false);
                        onOpenAddLink();
                      }}
                    >
                      <Add />
                      <Text>Add Link</Text>
                    </Button>
                    <Button
                      variant="secondary"
                      fillStyle="outline"
                      size="M"
                      onPress={() => {
                        setMoreOpen(false);
                        onOpenCardStudio();
                      }}
                    >
                      <UserAvatar />
                      <Text>Card Studio</Text>
                    </Button>
                    <Button
                      variant="secondary"
                      fillStyle="outline"
                      size="M"
                      onPress={() => {
                        setMoreOpen(false);
                        onOpenAbout();
                      }}
                    >
                      <InfoCircle />
                      <Text>About &amp; Hire</Text>
                    </Button>
                  </div>
                </div>
              </div>
            </Content>
            <Footer>
              <Button variant="secondary" onPress={() => setMoreOpen(false)}>
                Close
              </Button>
            </Footer>
          </Dialog>
        )}
      </DialogContainer>
    </>
  );
}
