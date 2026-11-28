import React, { useEffect, useState } from 'react';
import {
  ActionButton,
  Button,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Footer,
  Heading,
  Picker,
  PickerItem,
  Switch,
  Text,
  TextField,
  ToggleButton
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import Delete from '@react-spectrum/s2/icons/Delete';
import Star from '@react-spectrum/s2/icons/Star';
import StarFilled from '@react-spectrum/s2/icons/StarFilled';
import { makeId } from '../utils/storage.js';
import { useConfirmDelete } from './ConfirmDeleteDialog.jsx';

const LINK_CATEGORIES = [
  { id: 'website', label: 'Website' },
  { id: 'social', label: 'Social' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'booking', label: 'Booking' },
  { id: 'payment', label: 'Payment' },
  { id: 'other', label: 'Custom' }
];

export function AddLinkModal({ isOpen, state, onClose, onUpdateState, showToast }) {
  const links = state.business?.links || [];
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('website');
  const [url, setUrl] = useState('');
  const [pinned, setPinned] = useState(true);
  const { confirmDialog, requestDelete } = useConfirmDelete();

  useEffect(() => {
    if (isOpen) {
      setLabel('');
      setCategory('website');
      setUrl('');
      setPinned(true);
    }
  }, [isOpen]);

  const handleAddLink = async (e) => {
    e.preventDefault();
    const trimmedLabel = label.trim();
    const trimmedUrl = url.trim();
    if (!trimmedLabel || !trimmedUrl) {
      showToast('Enter both a label and URL.', 'negative');
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;

    await onUpdateState((draft) => {
      draft.business.links.push({
        id: makeId('lnk'),
        label: trimmedLabel,
        category,
        url: normalizedUrl,
        pinned
      });
    });

    setLabel('');
    setUrl('');
    showToast('Link saved to vault!', 'positive');
  };

  return (
    <>
      <DialogContainer onDismiss={onClose}>
        {isOpen && (
        <Dialog size="M" isDismissible>
          <Heading>Add &amp; Manage Quick Links</Heading>
          <Content>
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
              <form
                onSubmit={handleAddLink}
                className={style({
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  padding: 16,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1'
                })}
              >
                <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 })}>
                  <TextField
                    label="Link Label"
                    placeholder="LinkedIn, Portfolio, Calendly..."
                    value={label}
                    onChange={setLabel}
                    isRequired
                  />
                  <Picker
                    label="Category"
                    selectedKey={category}
                    onSelectionChange={(k) => setCategory(String(k))}
                  >
                    {LINK_CATEGORIES.map((c) => (
                      <PickerItem key={c.id} id={c.id}>
                        {c.label}
                      </PickerItem>
                    ))}
                  </Picker>
                </div>

                <TextField
                  label="URL"
                  placeholder="https://linkedin.com/in/yourname"
                  value={url}
                  onChange={setUrl}
                  isRequired
                />

                <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
                  <Switch isSelected={pinned} onChange={setPinned}>
                    Pin to Search shortcuts
                  </Switch>
                  <Button type="submit" variant="accent" size="S">
                    <Add />
                    <Text>Add Link</Text>
                  </Button>
                </div>
              </form>

              <Divider size="S" />

              <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                Saved Links ({links.length})
              </Text>

              <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '[240px]', overflowY: 'auto' })}>
                {links.length === 0 ? (
                  <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
                    <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                      No links saved yet. Add your first link above.
                    </Text>
                  </div>
                ) : (
                  links.map((l) => (
                    <div
                      key={l.id}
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
                      <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 })}>
                        <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>
                          {l.label} ({l.category || 'link'})
                        </Text>
                        <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', truncate: true })}>
                          {l.url}
                        </Text>
                      </div>
                      <div className={style({ display: 'flex', gap: 4, alignItems: 'center' })}>
                        <ToggleButton
                          size="S"
                          aria-label={`Pin ${l.label}`}
                          isSelected={Boolean(l.pinned)}
                          onChange={() =>
                            onUpdateState((draft) => {
                              const item = draft.business.links.find((x) => x.id === l.id);
                              if (item) item.pinned = !item.pinned;
                            })
                          }
                        >
                          {l.pinned ? <StarFilled /> : <Star />}
                        </ToggleButton>
                        <ActionButton
                          isQuiet
                          size="S"
                          aria-label={`Copy ${l.label} URL`}
                          onPress={() => {
                            navigator.clipboard?.writeText(l.url);
                            showToast('Copied URL!', 'positive');
                          }}
                        >
                          <Copy />
                        </ActionButton>
                        <ActionButton
                          isQuiet
                          size="S"
                          aria-label={`Delete ${l.label}`}
                          onPress={() =>
                            requestDelete({
                              title: `Delete quick link "${l.label}"?`,
                              message: 'Remove this saved URL from your Quick Links?',
                              confirmLabel: 'Delete Link',
                              onConfirm: () =>
                                onUpdateState((draft) => {
                                  draft.business.links = draft.business.links.filter((x) => x.id !== l.id);
                                })
                            })
                          }
                        >
                          <Delete />
                        </ActionButton>
                      </div>
                    </div>
                  ))
                )}
              </div>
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
    </>
  );
}
