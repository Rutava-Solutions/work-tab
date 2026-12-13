import React, { useEffect, useState } from 'react';
import { fromAbsolute, getLocalTimeZone, toCalendarDateTime } from '@internationalized/date';
import {
  Button,
  Content,
  DatePicker,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  Picker,
  PickerItem,
  Switch,
  Text,
  TextArea,
  TextField
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Add
} from '../ui/icons.jsx';
import { parseMoneyValue } from '../utils/currency.js';
import { DEFAULT_PROMPT_CATEGORIES, makeId } from '../utils/storage.js';
import { ensureNotificationPermission, scheduleReminderAlarm } from '../widgets/RemindersWidget.jsx';

const TITLES = {
  lead: 'Quick Add Lead',
  todo: 'Quick Add To-Do',
  reminder: 'Quick Add Reminder',
  note: 'Quick Add Note',
  prompt: 'Quick Add Prompt'
};

export function QuickAddModal({ isOpen, quickType, state, onClose, onUpdateState, showToast }) {
  const currency = state.settings?.currency || 'USD';
  const services = state.services || [];

  // Lead fields
  const [leadName, setLeadName] = useState('');
  const [leadContact, setLeadContact] = useState('');
  const [leadValue, setLeadValue] = useState('');
  const [leadServiceId, setLeadServiceId] = useState('none');

  // Todo fields
  const [todoText, setTodoText] = useState('');
  const [todoPriority, setTodoPriority] = useState('med');

  // Reminder fields
  const [remTitle, setRemTitle] = useState('');
  const [remDue, setRemDue] = useState(() =>
    toCalendarDateTime(fromAbsolute(Date.now() + 3600000, getLocalTimeZone()))
  );

  // Note fields
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteTint, setNoteTint] = useState('primary');
  const [notePinned, setNotePinned] = useState(false);

  // Prompt fields
  const promptCategories =
    Array.isArray(state.promptCategories) && state.promptCategories.length > 0
      ? state.promptCategories
      : DEFAULT_PROMPT_CATEGORIES;
  const [promptTitle, setPromptTitle] = useState('');
  const [promptCategory, setPromptCategory] = useState(promptCategories[0]);
  const [promptCustomCat, setPromptCustomCat] = useState('');
  const [promptBody, setPromptBody] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLeadName('');
    setLeadContact('');
    setLeadValue('');
    setLeadServiceId('none');
    setTodoText('');
    setTodoPriority('med');
    setRemTitle('');
    setRemDue(toCalendarDateTime(fromAbsolute(Date.now() + 3600000, getLocalTimeZone())));
    setNoteTitle('');
    setNoteBody('');
    setNoteTint('primary');
    setNotePinned(false);
    setPromptTitle('');
    setPromptCategory(promptCategories[0]);
    setPromptCustomCat('');
    setPromptBody('');
  }, [isOpen, quickType]);

  const handleSubmit = async (e) => {
    e?.preventDefault?.();

    if (quickType === 'lead') {
      const trimmed = leadName.trim();
      if (!trimmed) return showToast('Enter a lead name first.', 'negative');
      const picked = services.find((s) => s.id === leadServiceId);
      await onUpdateState((draft) => {
        draft.leads.unshift({
          id: makeId('lead'),
          name: trimmed,
          contact: leadContact.trim(),
          value: parseMoneyValue(leadValue),
          serviceId: picked ? picked.id : '',
          serviceName: picked ? picked.name : '',
          status: 'new',
          comments: [],
          createdAt: Date.now()
        });
      });
      showToast('Lead added to pipeline!', 'positive');
      onClose();
      return;
    }

    if (quickType === 'todo') {
      const trimmed = todoText.trim();
      if (!trimmed) return showToast('Enter a task description.', 'negative');
      await onUpdateState((draft) => {
        draft.todos.unshift({
          id: makeId('todo'),
          text: trimmed,
          priority: todoPriority,
          done: false,
          createdAt: Date.now()
        });
      });
      showToast('Task added!', 'positive');
      onClose();
      return;
    }

    if (quickType === 'reminder') {
      const trimmed = remTitle.trim();
      if (!trimmed || !remDue) return showToast('Enter a reminder title and due date.', 'negative');
      const dueAt =
        typeof remDue.toDate === 'function'
          ? remDue.toDate(getLocalTimeZone()).getTime()
          : Date.now() + 3600000;
      const reminder = {
        id: makeId('rem'),
        title: trimmed,
        dueAt,
        done: false,
        notified: false,
        createdAt: Date.now()
      };
      await ensureNotificationPermission();
      await scheduleReminderAlarm(reminder);
      await onUpdateState((draft) => {
        draft.reminders.push(reminder);
      });
      showToast('Reminder scheduled!', 'positive');
      onClose();
      return;
    }

    if (quickType === 'note') {
      if (!noteTitle.trim() && !noteBody.trim()) {
        return showToast('Write a title or note body.', 'negative');
      }
      await onUpdateState((draft) => {
        draft.notes.unshift({
          id: makeId('note'),
          title: noteTitle.trim() || 'Quick Note',
          body: noteBody.trim(),
          tint: noteTint,
          pinned: notePinned,
          updatedAt: Date.now()
        });
      });
      showToast('Note saved!', 'positive');
      onClose();
      return;
    }

    if (quickType === 'prompt') {
      const trimmedTitle = promptTitle.trim();
      const trimmedBody = promptBody.trim();
      if (!trimmedTitle || !trimmedBody) {
        return showToast('Enter a prompt title and content.', 'negative');
      }
      const chosenCat = promptCustomCat.trim() || promptCategory || promptCategories[0];
      await onUpdateState((draft) => {
        if (!Array.isArray(draft.promptCategories) || draft.promptCategories.length === 0) {
          draft.promptCategories = [...DEFAULT_PROMPT_CATEGORIES];
        }
        if (!draft.promptCategories.includes(chosenCat)) {
          draft.promptCategories.push(chosenCat);
        }
        if (!Array.isArray(draft.prompts)) draft.prompts = [];
        draft.prompts.unshift({
          id: makeId('prm'),
          title: trimmedTitle,
          category: chosenCat,
          model: '',
          tags: [],
          favorite: false,
          usageCount: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          body: trimmedBody
        });
      });
      showToast('Prompt saved!', 'positive');
      onClose();
    }
  };

  return (
    <DialogContainer onDismiss={onClose}>
      {isOpen && quickType && (
        <Dialog size="M" isDismissible>
          <Heading>{TITLES[quickType] || 'Quick Add'}</Heading>
          <Content>
            <form id="quick-add-form" onSubmit={handleSubmit} className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
              {quickType === 'lead' && (
                <>
                  <TextField
                    label="Lead / Client Name"
                    placeholder="Acme Corp"
                    value={leadName}
                    onChange={setLeadName}
                    isRequired
                    autoFocus
                  />
                  <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 })}>
                    <TextField
                      label="Email or Phone"
                      placeholder="ceo@acme.io"
                      value={leadContact}
                      onChange={setLeadContact}
                    />
                    <TextField
                      label={`Deal Value (${currency}, optional)`}
                      placeholder="2500"
                      value={leadValue}
                      onChange={setLeadValue}
                    />
                  </div>
                  <Picker
                    label="Product / Service"
                    selectedKey={leadServiceId}
                    onSelectionChange={(k) => setLeadServiceId(String(k))}
                  >
                    <PickerItem id="none">General Inquiry</PickerItem>
                    {services.map((s) => (
                      <PickerItem key={s.id} id={s.id}>
                        {s.price ? `${s.name} (${s.price})` : s.name}
                      </PickerItem>
                    ))}
                  </Picker>
                </>
              )}

              {quickType === 'todo' && (
                <>
                  <TextField
                    label="Task"
                    placeholder="Ship release checklist..."
                    value={todoText}
                    onChange={setTodoText}
                    isRequired
                    autoFocus
                  />
                  <Picker
                    label="Priority"
                    selectedKey={todoPriority}
                    onSelectionChange={(k) => setTodoPriority(String(k))}
                  >
                    <PickerItem id="med">Medium</PickerItem>
                    <PickerItem id="high">High</PickerItem>
                    <PickerItem id="low">Low</PickerItem>
                  </Picker>
                </>
              )}

              {quickType === 'reminder' && (
                <>
                  <TextField
                    label="Reminder"
                    placeholder="Follow up with client..."
                    value={remTitle}
                    onChange={setRemTitle}
                    isRequired
                    autoFocus
                  />
                  <DatePicker
                    label="Date & Time"
                    value={remDue}
                    onChange={setRemDue}
                    granularity="minute"
                  />
                </>
              )}

              {quickType === 'note' && (
                <>
                  <TextField
                    label="Title"
                    placeholder="Meeting snippet..."
                    value={noteTitle}
                    onChange={setNoteTitle}
                    autoFocus
                  />
                  <TextArea
                    label="Content"
                    placeholder="Write your note..."
                    value={noteBody}
                    onChange={setNoteBody}
                  />
                  <div className={style({ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 12 })}>
                    <Picker label="Card Tint" selectedKey={noteTint} onSelectionChange={(k) => setNoteTint(String(k))}>
                      <PickerItem id="primary">Accent Blue</PickerItem>
                      <PickerItem id="secondary">Seafoam</PickerItem>
                      <PickerItem id="tertiary">Indigo</PickerItem>
                      <PickerItem id="default">Neutral</PickerItem>
                    </Picker>
                    <Switch isSelected={notePinned} onChange={setNotePinned}>
                      Pin note
                    </Switch>
                  </div>
                </>
              )}

              {quickType === 'prompt' && (
                <>
                  <TextField
                    label="Prompt Title"
                    placeholder="e.g., Landing Page Rewrite..."
                    value={promptTitle}
                    onChange={setPromptTitle}
                    isRequired
                    autoFocus
                  />
                  <div className={style({ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 })}>
                    <Picker
                      label="Category"
                      selectedKey={promptCategory}
                      onSelectionChange={(k) => setPromptCategory(String(k))}
                    >
                      {promptCategories.map((c) => (
                        <PickerItem key={c} id={c}>
                          {c}
                        </PickerItem>
                      ))}
                    </Picker>
                    <TextField
                      label="Or New Category (Optional)"
                      placeholder="Custom category..."
                      value={promptCustomCat}
                      onChange={setPromptCustomCat}
                    />
                  </div>
                  <TextArea
                    label="Prompt Content"
                    placeholder="Write your prompt... Use {{var}} for quick placeholders."
                    value={promptBody}
                    onChange={setPromptBody}
                  />
                </>
              )}
            </form>
          </Content>
          <Footer>
            <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
              <Button variant="secondary" onPress={onClose}>
                Cancel
              </Button>
              <Button type="submit" form="quick-add-form" variant="accent">
                <Add />
                <Text>Save</Text>
              </Button>
            </div>
          </Footer>
        </Dialog>
      )}
    </DialogContainer>
  );
}
