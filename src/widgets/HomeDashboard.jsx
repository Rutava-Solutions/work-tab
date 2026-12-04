import React, { useMemo } from 'react';
import { ActionButton, Badge, Button, Divider, StatusLight, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import ChevronRight from '@react-spectrum/s2/icons/ChevronRight';
import Bell from '@react-spectrum/s2/icons/Bell';
import CalendarAdd from '@react-spectrum/s2/icons/CalendarAdd';
import CheckBoxIcon from '@react-spectrum/s2/icons/CheckBox';
import CommentIcon from '@react-spectrum/s2/icons/Comment';
import Copy from '@react-spectrum/s2/icons/Copy';
import Download from '@react-spectrum/s2/icons/Download';
import FileText from '@react-spectrum/s2/icons/FileText';
import LinkIcon from '@react-spectrum/s2/icons/Link';
import PromptIcon from '@react-spectrum/s2/icons/Prompt';
import Share from '@react-spectrum/s2/icons/Share';
import TextAdd from '@react-spectrum/s2/icons/TextAdd';
import UserAdd from '@react-spectrum/s2/icons/UserAdd';
import UserAvatar from '@react-spectrum/s2/icons/UserAvatar';
import UserGroup from '@react-spectrum/s2/icons/UserGroup';
import { STAGE_META, LEAD_STAGES } from '../components/LeadDetailModal.jsx';
import { formatMoney, parseMoneyValue } from '../utils/currency.js';
import { buildShareBlurb, buildVCardString, downloadTextFile } from '../utils/vcard.js';
import { CalendarWidget } from './CalendarWidget.jsx';
import { ClockWidget } from './ClockWidget.jsx';
import { IdentityCardsWidget } from './IdentityCardsWidget.jsx';
import { LinksWidget } from './LinksWidget.jsx';

const PRIORITY_VARIANT = {
  high: 'negative',
  med: 'notice',
  low: 'positive'
};

const cardClass = style({
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

const feedCardClass = style({
  gridColumnEnd: { default: 'span 12', md: 'span 6', xl: 'span 3' },
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  height: '[360px]',
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

function formatDueShort(ts) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(ts));
}

export function HomeDashboard({
  state,
  onUpdateState,
  onNavigate,
  onOpenQuickAdd,
  onOpenAddLink,
  onOpenEditProfile,
  onOpenEditBiz,
  onOpenFullProfile,
  onOpenCardStudio,
  onOpenLeadDetail,
  showToast
}) {
  const currency = state.settings?.currency || 'USD';
  const safeName = (state.profile?.name || 'contact').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const todos = state.todos || [];
  const activeTodos = todos.filter((t) => !t.done);
  const doneTodos = todos.filter((t) => t.done);

  const reminders = useMemo(
    () =>
      [...(state.reminders || [])].sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return a.dueAt - b.dueAt;
      }),
    [state.reminders]
  );
  const activeReminders = reminders.filter((r) => !r.done);

  const notes = useMemo(
    () =>
      [...(state.notes || [])].sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      }),
    [state.notes]
  );

  const leads = state.leads || [];
  const wonCount = leads.filter((l) => l.status === 'won').length;
  const totalPipelineValue = useMemo(
    () => leads.reduce((sum, l) => sum + parseMoneyValue(l.value), 0),
    [leads]
  );

  const recentLeads = leads.slice(0, 10);
  const recentTodos = (activeTodos.length > 0 ? activeTodos : todos).slice(0, 10);
  const recentReminders = (activeReminders.length > 0 ? activeReminders : reminders).slice(0, 10);
  const recentNotes = notes.slice(0, 10);

  const quickCreateActions = [
    { id: 'lead', label: 'Lead', icon: UserAdd, variant: 'accent', onPress: () => onOpenQuickAdd('lead') },
    { id: 'invoice', label: 'Invoice', icon: FileText, variant: 'secondary', onPress: () => onNavigate('invoices') },
    { id: 'quote', label: 'Quote', icon: TextAdd, variant: 'secondary', onPress: () => onNavigate('quotes') },
    { id: 'todo', label: 'To-Do', icon: CheckBoxIcon, variant: 'secondary', onPress: () => onOpenQuickAdd('todo') },
    { id: 'reminder', label: 'Reminder', icon: CalendarAdd, variant: 'secondary', onPress: () => onOpenQuickAdd('reminder') },
    { id: 'note', label: 'Note', icon: FileText, variant: 'secondary', onPress: () => onOpenQuickAdd('note') },
    { id: 'prompt', label: 'Prompt', icon: PromptIcon, variant: 'secondary', onPress: () => onOpenQuickAdd('prompt') },
    { id: 'link', label: 'Link', icon: LinkIcon, variant: 'secondary', onPress: onOpenAddLink }
  ];

  const shareActions = [
    {
      id: 'save-vcf',
      label: 'Save .vcf',
      icon: Download,
      variant: 'accent',
      onPress: () => {
        downloadTextFile(`${safeName}.vcf`, buildVCardString(state, { compact: false }));
        showToast('vCard (.vcf) downloaded!', 'positive');
      }
    },
    {
      id: 'copy-vcf',
      label: 'Copy vCard',
      icon: Copy,
      variant: 'secondary',
      onPress: () => {
        navigator.clipboard?.writeText(buildVCardString(state, { compact: false }));
        showToast('vCard text copied!', 'positive');
      }
    },
    {
      id: 'share-kit',
      label: 'Share Kit',
      icon: Share,
      variant: 'secondary',
      onPress: () => {
        navigator.clipboard?.writeText(buildShareBlurb(state));
        showToast('Business info & links copied!', 'positive');
      }
    },
    {
      id: 'studio',
      label: 'Card Studio',
      icon: UserAvatar,
      variant: 'secondary',
      onPress: () => onOpenCardStudio('business')
    }
  ];

  return (
    <>
      {/* Row 1: Clock (3) + Actual Personal & Business Cards (6) + Calendar (3) */}
      <ClockWidget state={state} onUpdateState={onUpdateState} />
      <IdentityCardsWidget
        state={state}
        onEditProfile={onOpenEditProfile}
        onEditBizInfo={onOpenEditBiz}
        onOpenFullProfile={onOpenFullProfile}
        onOpenCardStudio={onOpenCardStudio}
        showToast={showToast}
      />
      <CalendarWidget state={state} onUpdateState={onUpdateState} showToast={showToast} />

      {/* Row 2: Workspace Stats (6) + Quick Add & Share Rounded Icon Buttons (6) */}
      <article
        aria-label="Workspace stats"
        className={cardClass}
        style={{ gridColumn: 'span 12 / span 12' }}
      >
        <div
          className={style({
            display: 'grid',
            gridTemplateColumns: { default: '1fr', lg: '[minmax(0, 1fr) minmax(0, 1.25fr)]' },
            gap: 20,
            alignItems: 'center'
          })}
        >
          {/* Stats Summary */}
          <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
            <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
              <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Overview &amp; Stats</Text>
              <ActionButton isQuiet size="S" onPress={() => onNavigate('analytics')}>
                <Text>Analytics</Text>
                <ChevronRight />
              </ActionButton>
            </div>
            <div className={style({ display: 'grid', gridTemplateColumns: { default: '[repeat(2, minmax(0, 1fr))]', sm: '[repeat(auto-fit, minmax(150px, 1fr))]' }, gap: 12 })}>
              <div className={style({ padding: 12, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
                <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>PIPELINE VALUE</Text>
                <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
                  {formatMoney(totalPipelineValue, currency)}
                </Text>
                <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                  {leads.length} leads · {wonCount} won
                </Text>
              </div>

              <div className={style({ padding: 12, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
                <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>TASKS</Text>
                <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>{activeTodos.length} active</Text>
                <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>{doneTodos.length} completed</Text>
              </div>

              <div className={style({ padding: 12, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
                <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>REMINDERS</Text>
                <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>{activeReminders.length} due</Text>
                <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>{reminders.length} total</Text>
              </div>

              <div className={style({ padding: 12, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 4 })}>
                <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>NOTES &amp; LINKS</Text>
                <Text styles={style({ font: 'heading-sm', fontWeight: 'bold' })}>
                  {notes.length} notes
                </Text>
                <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                  {(state.business?.links || []).length} quick links
                </Text>
              </div>
            </div>
          </div>

          {/* Quick Add & Share Big Rounded Icon Buttons */}
          <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
            <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
              <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Quick Actions &amp; Share</Text>
              <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>1-Click Create &amp; Share</Text>
            </div>

            <div className={style({ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' })}>
              {quickCreateActions.map((act) => {
                const Icon = act.icon;
                return (
                  <div key={act.id} className={style({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 })}>
                    <Button
                      variant={act.variant}
                      size="L"
                      aria-label={`Quick add ${act.label}`}
                      onPress={act.onPress}
                      UNSAFE_style={{ width: 54, height: 54, borderRadius: '9999px', padding: 0 }}
                    >
                      <Icon />
                    </Button>
                    <Text styles={style({ font: 'detail', fontWeight: 'medium' })}>{act.label}</Text>
                  </div>
                );
              })}

              <div className="mobile-hide-divider">
                <Divider orientation="vertical" size="S" styles={style({ height: 48 })} />
              </div>

              {shareActions.map((act) => {
                const Icon = act.icon;
                return (
                  <div key={act.id} className={style({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 })}>
                    <Button
                      variant={act.variant}
                      fillStyle={act.variant === 'secondary' ? 'outline' : 'fill'}
                      size="L"
                      aria-label={act.label}
                      onPress={act.onPress}
                      UNSAFE_style={{ width: 54, height: 54, borderRadius: '9999px', padding: 0 }}
                    >
                      <Icon />
                    </Button>
                    <Text styles={style({ font: 'detail', fontWeight: 'medium' })}>{act.label}</Text>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </article>

      {/* Row 3: Links Row */}
      <LinksWidget state={state} onUpdateState={onUpdateState} onOpenAddLink={onOpenAddLink} showToast={showToast} />

      {/* Row 4: Top 10 Recent Data Feeds (Read-only overview; full CRUD lives in each section tab) */}
      {/* Recent Top 10 Leads */}
      <article aria-label="Recent leads" className={feedCardClass}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <UserGroup />
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Recent Leads</Text>
            <Badge variant="neutral" fillStyle="subtle" size="S">
              {recentLeads.length}/{leads.length}
            </Badge>
          </div>
          <ActionButton isQuiet size="S" onPress={() => onNavigate('leads')}>
            <Text>Manage</Text>
            <ChevronRight />
          </ActionButton>
        </div>

        <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
          {recentLeads.length === 0 ? (
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                No leads yet. Use Quick Add Lead above or open Leads tab.
              </Text>
            </div>
          ) : (
            recentLeads.map((lead) => {
              const stage = STAGE_META[lead.status] || LEAD_STAGES[0];
              const commentCount = lead.comments?.length || 0;
              return (
                <ActionButton
                  key={lead.id}
                  isQuiet
                  onPress={() => onOpenLeadDetail(lead.id)}
                  styles={style({ width: 'full', justifyContent: 'space-between' })}
                >
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                    <StatusLight variant={stage.variant} />
                    <Text styles={style({ font: 'body-sm', fontWeight: 'medium', truncate: true })}>{lead.name}</Text>
                  </div>
                  <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 })}>
                    {Number(lead.value) > 0 && (
                      <Badge variant="positive" fillStyle="subtle" size="S">
                        {formatMoney(lead.value, currency)}
                      </Badge>
                    )}
                    {commentCount > 0 && (
                      <span className={style({ display: 'inline-flex', alignItems: 'center', gap: 4 })}>
                        <CommentIcon />
                        <Text styles={style({ font: 'detail' })}>{commentCount}</Text>
                      </span>
                    )}
                  </div>
                </ActionButton>
              );
            })
          )}
        </div>
      </article>

      {/* Recent Top 10 To-Dos */}
      <article aria-label="Recent to-dos" className={feedCardClass}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <CheckBoxIcon />
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Recent To-Dos</Text>
            <Badge variant="neutral" fillStyle="subtle" size="S">
              {recentTodos.length}/{todos.length}
            </Badge>
          </div>
          <ActionButton isQuiet size="S" onPress={() => onNavigate('todos')}>
            <Text>Manage</Text>
            <ChevronRight />
          </ActionButton>
        </div>

        <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
          {recentTodos.length === 0 ? (
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                All caught up. Use Quick Add To-Do above or open To-Do tab.
              </Text>
            </div>
          ) : (
            recentTodos.map((todo) => (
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
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                  <StatusLight variant={PRIORITY_VARIANT[todo.priority] || 'notice'} />
                  <Text styles={style({ font: 'body-sm', truncate: true })}>{todo.text}</Text>
                </div>
                <Badge variant={todo.done ? 'positive' : 'neutral'} fillStyle="subtle" size="S">
                  {todo.done ? 'Done' : todo.priority || 'med'}
                </Badge>
              </div>
            ))
          )}
        </div>
      </article>

      {/* Recent Top 10 Reminders */}
      <article aria-label="Recent reminders" className={feedCardClass}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <Bell />
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Recent Reminders</Text>
            <Badge variant="neutral" fillStyle="subtle" size="S">
              {recentReminders.length}/{reminders.length}
            </Badge>
          </div>
          <ActionButton isQuiet size="S" onPress={() => onNavigate('reminders')}>
            <Text>Manage</Text>
            <ChevronRight />
          </ActionButton>
        </div>

        <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
          {recentReminders.length === 0 ? (
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                No reminders scheduled yet.
              </Text>
            </div>
          ) : (
            recentReminders.map((rem) => (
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
                <Text styles={style({ font: 'body-sm', fontWeight: 'medium', truncate: true })}>{rem.title}</Text>
                <Text styles={style({ font: 'detail', color: 'neutral-subdued', flexShrink: 0 })}>
                  {formatDueShort(rem.dueAt)}
                </Text>
              </div>
            ))
          )}
        </div>
      </article>

      {/* Recent Top 10 Notes */}
      <article aria-label="Recent notes" className={feedCardClass}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <FileText />
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Recent Notes</Text>
            <Badge variant="neutral" fillStyle="subtle" size="S">
              {recentNotes.length}/{notes.length}
            </Badge>
          </div>
          <ActionButton isQuiet size="S" onPress={() => onNavigate('notes')}>
            <Text>Manage</Text>
            <ChevronRight />
          </ActionButton>
        </div>

        <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
          {recentNotes.length === 0 ? (
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                No notes yet. Tap Note quick action above to jot something down.
              </Text>
            </div>
          ) : (
            recentNotes.map((note) => (
              <div
                key={note.id}
                className={style({
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  paddingX: 12,
                  paddingY: 8,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1'
                })}
              >
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>{note.title}</Text>
                {note.body && (
                  <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>{note.body}</Text>
                )}
              </div>
            ))
          )}
        </div>
      </article>
    </>
  );
}
