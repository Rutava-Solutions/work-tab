import React, { useEffect, useState } from 'react';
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
  Picker,
  PickerItem,
  StatusLight,
  Text,
  TextArea,
  TextField
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import CommentIcon from '@react-spectrum/s2/icons/Comment';
import Copy from '@react-spectrum/s2/icons/Copy';
import Delete from '@react-spectrum/s2/icons/Delete';
import People from '@react-spectrum/s2/icons/People';
import Send from '@react-spectrum/s2/icons/Send';
import { formatMoney, parseMoneyValue } from '../utils/currency.js';
import { makeId } from '../utils/storage.js';
import { useConfirmDelete } from './ConfirmDeleteDialog.jsx';

export const LEAD_STAGES = [
  { id: 'new', label: 'New', variant: 'informative' },
  { id: 'contacted', label: 'Contacted', variant: 'notice' },
  { id: 'qualified', label: 'Qualified', variant: 'accent' },
  { id: 'won', label: 'Won', variant: 'positive' }
];

export const STAGE_META = Object.fromEntries(LEAD_STAGES.map((s) => [s.id, s]));

export function LeadDetailModal({ isOpen, state, leadId, onClose, onUpdateState, showToast }) {
  const lead = (state.leads || []).find((l) => l.id === leadId) || null;
  const currency = state.settings?.currency || 'USD';

  const [commentText, setCommentText] = useState('');
  const [editValue, setEditValue] = useState('');
  const { confirmDialog, requestDelete } = useConfirmDelete();

  useEffect(() => {
    if (isOpen && lead) {
      setCommentText('');
      setEditValue(lead.value ? String(lead.value) : '');
    }
  }, [isOpen, lead?.id]);

  if (!isOpen || !lead) {
    return <DialogContainer onDismiss={onClose}>{null}</DialogContainer>;
  }

  const stage = STAGE_META[lead.status] || LEAD_STAGES[0];
  const comments = lead.comments || [];

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    await onUpdateState((draft) => {
      const target = draft.leads.find((l) => l.id === lead.id);
      if (!target) return;
      target.comments = target.comments || [];
      target.comments.unshift({
        id: makeId('cmt'),
        text: trimmed,
        createdAt: Date.now()
      });
    });
    setCommentText('');
    showToast('Comment added!', 'positive');
  };

  const handleSaveValue = async () => {
    const numeric = parseMoneyValue(editValue);
    await onUpdateState((draft) => {
      const target = draft.leads.find((l) => l.id === lead.id);
      if (target) target.value = numeric;
    });
    showToast('Deal value updated!', 'positive');
  };

  return (
    <>
      <DialogContainer onDismiss={onClose}>
        <Dialog size="M" isDismissible>
        <Heading>{lead.name}</Heading>
        <Content>
          <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
            <div
              className={style({
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                padding: 16,
                borderRadius: 'lg',
                backgroundColor: 'layer-1'
              })}
            >
              <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 })}>
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                  <StatusLight variant={stage.variant} />
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{stage.label}</Text>
                  {lead.serviceName && (
                    <Badge variant="neutral" fillStyle="subtle" size="S">
                      {lead.serviceName}
                    </Badge>
                  )}
                  {Number(lead.value) > 0 && (
                    <Badge variant="positive" fillStyle="subtle" size="S">
                      {formatMoney(lead.value, currency)}
                    </Badge>
                  )}
                </div>
                <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                  {lead.contact || 'No contact info added'}
                </Text>
              </div>

              {lead.contact && (
                <ActionButton
                  size="S"
                  onPress={() => {
                    navigator.clipboard?.writeText(lead.contact);
                    showToast('Copied contact!', 'positive');
                  }}
                >
                  <Copy />
                  <Text>Copy Contact</Text>
                </ActionButton>
              )}
            </div>

            <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, alignItems: 'end' })}>
              <Picker
                label="Pipeline Stage"
                selectedKey={lead.status || 'new'}
                onSelectionChange={(k) =>
                  onUpdateState((draft) => {
                    const target = draft.leads.find((l) => l.id === lead.id);
                    if (target) target.status = String(k);
                  })
                }
              >
                {LEAD_STAGES.map((s) => (
                  <PickerItem key={s.id} id={s.id}>
                    {s.label}
                  </PickerItem>
                ))}
              </Picker>

              <div className={style({ display: 'flex', gap: 8, alignItems: 'end' })}>
                <TextField
                  label={`Deal Value (${currency})`}
                  placeholder="2500"
                  value={editValue}
                  onChange={setEditValue}
                  styles={style({ flexGrow: 1 })}
                />
                <Button variant="secondary" onPress={handleSaveValue}>
                  Save
                </Button>
              </div>
            </div>

            <Divider size="S" />

            <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
              <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
                <CommentIcon />
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>Comments ({comments.length})</Text>
              </div>

              <form onSubmit={handleAddComment} className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
                <TextArea
                  aria-label="Add comment about this lead"
                  placeholder="Log call notes, pricing feedback, or next follow-up..."
                  value={commentText}
                  onChange={setCommentText}
                />
                <div className={style({ display: 'flex', justifyContent: 'end' })}>
                  <Button type="submit" variant="accent" size="S" isDisabled={!commentText.trim()}>
                    <Send />
                    <Text>Add Comment</Text>
                  </Button>
                </div>
              </form>

              <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '[200px]', overflowY: 'auto' })}>
                {comments.length === 0 ? (
                  <div className={style({ padding: 12, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
                    <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                      No comments yet. Add your first note above.
                    </Text>
                  </div>
                ) : (
                  comments.map((cmt) => (
                    <div
                      key={cmt.id}
                      className={style({
                        padding: 12,
                        borderRadius: 'lg',
                        backgroundColor: 'layer-1',
                        display: 'flex',
                        alignItems: 'start',
                        justifyContent: 'space-between',
                        gap: 8
                      })}
                    >
                      <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 })}>
                        <Text styles={style({ font: 'body-sm', color: 'body' })}>{cmt.text}</Text>
                        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>
                          {new Date(cmt.createdAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </Text>
                      </div>
                      <ActionButton
                        isQuiet
                        size="S"
                        aria-label="Delete comment"
                        onPress={() =>
                          requestDelete({
                            title: 'Delete comment?',
                            message: 'Permanently remove this comment from the lead thread?',
                            confirmLabel: 'Delete Comment',
                            onConfirm: () =>
                              onUpdateState((draft) => {
                                const target = draft.leads.find((l) => l.id === lead.id);
                                if (target) {
                                  target.comments = (target.comments || []).filter((x) => x.id !== cmt.id);
                                }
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
          </div>
        </Content>
        <Footer>
          <div className={style({ display: 'flex', justifyContent: 'space-between', gap: 8, width: 'full', flexWrap: 'wrap' })}>
            <Button
              variant="secondary"
              fillStyle="outline"
              onPress={async () => {
                const contactStr = String(lead.contact || '').trim();
                const looksEmail = contactStr.includes('@');
                await onUpdateState((draft) => {
                  draft.clients = draft.clients || [];
                  const exists = draft.clients.some(
                    (c) => (c.name || '').toLowerCase() === (lead.name || '').toLowerCase()
                  );
                  if (!exists) {
                    draft.clients.unshift({
                      id: makeId('cli'),
                      name: lead.name,
                      company: '',
                      email: looksEmail ? contactStr : '',
                      phone: looksEmail ? '' : contactStr,
                      address: '',
                      notes: lead.serviceName ? `Interested in: ${lead.serviceName}` : '',
                      communications: (lead.comments || []).map((cmt) => ({
                        id: makeId('comm'),
                        channel: 'note',
                        summary: cmt.text,
                        createdAt: cmt.createdAt || Date.now()
                      })),
                      createdAt: Date.now(),
                      updatedAt: Date.now()
                    });
                  }
                });
                showToast(`${lead.name} saved to Client Management!`, 'positive');
              }}
            >
              <People />
              <Text>Promote to Client</Text>
            </Button>
            <Button variant="secondary" onPress={onClose}>
              Done
            </Button>
          </div>
        </Footer>
        </Dialog>
      </DialogContainer>
      {confirmDialog}
    </>
  );
}
