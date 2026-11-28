import React, { useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Content,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  Picker,
  PickerItem,
  Switch,
  Text,
  TextArea,
  TextField,
  ToggleButton
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import Copy from '@react-spectrum/s2/icons/Copy';
import Delete from '@react-spectrum/s2/icons/Delete';
import Edit from '@react-spectrum/s2/icons/Edit';
import FileText from '@react-spectrum/s2/icons/FileText';
import ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import PinOn from '@react-spectrum/s2/icons/PinOn';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

const NOTE_TINTS = [
  { id: 'default', label: 'Neutral' },
  { id: 'primary', label: 'Accent Blue' },
  { id: 'secondary', label: 'Seafoam' },
  { id: 'tertiary', label: 'Indigo' }
];

const noteTintClass = {
  default: style({ backgroundColor: 'layer-1' }),
  primary: style({ backgroundColor: 'accent-subtle' }),
  secondary: style({ backgroundColor: 'seafoam-subtle' }),
  tertiary: style({ backgroundColor: 'indigo-subtle' })
};

function NoteEditorDialog({ existingNote, onClose, onSave, showToast }) {
  const [title, setTitle] = useState(existingNote?.title || '');
  const [body, setBody] = useState(existingNote?.body || '');
  const [tint, setTint] = useState(existingNote?.tint || 'primary');
  const [pinned, setPinned] = useState(Boolean(existingNote?.pinned));

  const handleSave = async () => {
    if (!title.trim() && !body.trim()) {
      showToast('Please write a title or some content.', 'negative');
      return;
    }
    await onSave({
      id: existingNote?.id || makeId('note'),
      title: title.trim() || 'Quick Note',
      body: body.trim(),
      tint,
      pinned,
      updatedAt: Date.now()
    });
    onClose();
  };

  return (
    <Dialog size="M" isDismissible>
      <Heading>{existingNote ? 'Edit Note' : 'New Note'}</Heading>
      <Content>
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
          <TextField
            label="Title"
            placeholder="Meeting idea, pitch, snippet..."
            value={title}
            onChange={setTitle}
          />
          <TextArea
            label="Content"
            placeholder="Write anything..."
            value={body}
            onChange={setBody}
          />
          <div className={style({ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
            <Picker
              label="Card Tint"
              selectedKey={tint}
              onSelectionChange={(k) => setTint(String(k))}
              styles={style({ width: 160 })}
            >
              {NOTE_TINTS.map((t) => (
                <PickerItem key={t.id} id={t.id}>
                  {t.label}
                </PickerItem>
              ))}
            </Picker>
            <Switch isSelected={pinned} onChange={setPinned}>
              Pin note
            </Switch>
          </div>
        </div>
      </Content>
      <Footer>
        <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button variant="accent" onPress={handleSave}>
            Save Note
          </Button>
        </div>
      </Footer>
    </Dialog>
  );
}

const noteCardFull = style({
  gridColumnEnd: 'span 12',
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  minHeight: '[540px]',
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

const noteCardCompact = style({
  gridColumnEnd: { default: 'span 12', lg: 'span 4' },
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  height: '[380px]',
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

export function NotesWidget({ state, onUpdateState, showToast, fullPage = false }) {
  const [editingNote, setEditingNote] = useState(undefined);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const notes = [...(state.notes || [])].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
  const selectedNotes = notes.filter((n) => selectedIds.includes(n.id));

  return (
    <article aria-label="Notes" className={fullPage ? noteCardFull : noteCardCompact}>
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <FileText />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Notes &amp; Scratchpad</Text>
          <Badge variant="neutral" fillStyle="subtle">
            {notes.length}
          </Badge>
        </div>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <ToggleButton
            size="S"
            isSelected={selectMode}
            onChange={(val) => {
              setSelectMode(val);
              if (!val) setSelectedIds([]);
            }}
          >
            <ListMultiSelect />
            <Text>Select</Text>
          </ToggleButton>
          <Button variant="secondary" size="S" onPress={() => setEditingNote(null)}>
            <Add />
            <Text>New Note</Text>
          </Button>
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={notes.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(notes.map((n) => n.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'notes-export.csv',
              [
                { header: 'Title', accessor: 'title' },
                { header: 'Body', accessor: 'body' },
                { header: 'Pinned', accessor: (n) => (n.pinned ? 'Yes' : 'No') }
              ],
              selectedNotes
            );
            showToast(`Exported ${selectedNotes.length} notes as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('notes-export.json', selectedNotes);
            showToast(`Exported ${selectedNotes.length} notes as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.notes = draft.notes.filter((n) => !selectedIds.includes(n.id));
            });
            showToast(`Deleted ${selectedIds.length} notes.`);
            setSelectedIds([]);
          }}
          extraActions={
            <ActionButton
              size="S"
              isDisabled={selectedIds.length === 0}
              onPress={async () => {
                await onUpdateState((draft) => {
                  for (const n of draft.notes) {
                    if (selectedIds.includes(n.id)) n.pinned = !n.pinned;
                  }
                });
                showToast('Toggled pin on selected notes!', 'positive');
              }}
            >
              <Text>Toggle Pin</Text>
            </ActionButton>
          }
        />
      )}

      {notes.length === 0 ? (
        <div className={style({ padding: 20, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center', flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
          <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
            Capture quick ideas, snippets, or meeting notes. Click New Note to start.
          </Text>
        </div>
      ) : (
        <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
          {notes.map((n) => (
            <div
              key={n.id}
              className={`${noteTintClass[n.tint] || noteTintClass.default} ${style({
                padding: 16,
                borderRadius: 'lg',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                minHeight: '[130px]'
              })}`}
            >
              <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                  {selectMode && (
                    <Checkbox
                      aria-label={`Select ${n.title || 'note'}`}
                      isSelected={selectedIds.includes(n.id)}
                      onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, n.id))}
                    />
                  )}
                  {n.pinned && <PinOn />}
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold', truncate: true })}>
                    {n.title || 'Quick Note'}
                  </Text>
                </div>
              </div>
              <Text
                styles={style({ font: 'body-sm', flexGrow: 1 })}
                UNSAFE_style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 110, overflow: 'hidden' }}
              >
                {n.body || ''}
              </Text>
              <div className={style({ display: 'flex', justifyContent: 'end', gap: 2 })}>
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Copy ${n.title || 'note'}`}
                  onPress={() => {
                    navigator.clipboard?.writeText(n.body ? `${n.title}\n\n${n.body}` : n.title);
                    showToast('Note copied!', 'positive');
                  }}
                >
                  <Copy />
                </ActionButton>
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Edit ${n.title || 'note'}`}
                  onPress={() => setEditingNote(n)}
                >
                  <Edit />
                </ActionButton>
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Delete ${n.title || 'note'}`}
                  onPress={() =>
                    requestDelete({
                      title: `Delete note "${n.title || 'Untitled Note'}"?`,
                      message: 'This note will be permanently deleted.',
                      confirmLabel: 'Delete Note',
                      onConfirm: () =>
                        onUpdateState((draft) => {
                          draft.notes = draft.notes.filter((x) => x.id !== n.id);
                        })
                    })
                  }
                >
                  <Delete />
                </ActionButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <DialogContainer onDismiss={() => setEditingNote(undefined)}>
        {editingNote !== undefined && (
          <NoteEditorDialog
            existingNote={editingNote}
            onClose={() => setEditingNote(undefined)}
            showToast={showToast}
            onSave={async (saved) => {
              await onUpdateState((draft) => {
                const idx = draft.notes.findIndex((x) => x.id === saved.id);
                if (idx >= 0) draft.notes[idx] = saved;
                else draft.notes.unshift(saved);
              });
              showToast('Note saved!', 'positive');
            }}
          />
        )}
      </DialogContainer>
      {confirmDialog}
    </article>
  );
}
