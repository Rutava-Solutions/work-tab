import React, { useState } from 'react';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Picker,
  PickerItem,
  SegmentedControl,
  SegmentedControlItem,
  StatusLight,
  Text,
  TextField,
  ToggleButton
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import CheckBoxIcon from '@react-spectrum/s2/icons/CheckBox';
import Delete from '@react-spectrum/s2/icons/Delete';
import ListMultiSelect from '@react-spectrum/s2/icons/ListMultiSelect';
import Refresh from '@react-spectrum/s2/icons/Refresh';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { todayIsoDate } from '../utils/billing.js';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { addFrequencyToIso, materializeDueRecurringTasks, RECURRING_FREQUENCIES } from '../utils/recurring.js';
import { makeId } from '../utils/storage.js';

const PRIORITY_VARIANT = {
  high: 'negative',
  med: 'notice',
  low: 'positive'
};

const todoCardFull = style({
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

const todoCardCompact = style({
  gridColumnEnd: { default: 'span 12', md: 'span 6', lg: 'span 4' },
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

export function TodosWidget({ state, onUpdateState, showToast, fullPage = false }) {
  const [filter, setFilter] = useState('active');
  const [text, setText] = useState('');
  const [priority, setPriority] = useState('med');
  const [repeatFreq, setRepeatFreq] = useState('none');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const todos = state.todos || [];
  const recurringTasks = state.recurringTasks || [];
  const doneCount = todos.filter((t) => t.done).length;
  const filtered = todos.filter((t) => (filter === 'done' ? t.done : !t.done));
  const selectedTodos = todos.filter((t) => selectedIds.includes(t.id));

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    if (repeatFreq !== 'none') {
      const todayIso = todayIsoDate(0);
      await onUpdateState((draft) => {
        draft.recurringTasks = draft.recurringTasks || [];
        draft.recurringTasks.unshift({
          id: makeId('rec'),
          text: trimmed,
          priority,
          frequency: repeatFreq,
          active: true,
          nextDueDate: todayIso,
          lastGeneratedAt: 0,
          createdAt: Date.now()
        });
        materializeDueRecurringTasks(draft, todayIso);
      });
      showToast?.(`Recurring (${repeatFreq}) task created!`, 'positive');
    } else {
      await onUpdateState((draft) => {
        draft.todos.unshift({
          id: makeId('todo'),
          text: trimmed,
          priority,
          done: false,
          createdAt: Date.now()
        });
      });
    }
    setText('');
    setRepeatFreq('none');
  };

  return (
    <article aria-label="To-do list" className={fullPage ? todoCardFull : todoCardCompact}>
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <CheckBoxIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>To-Do List</Text>
          <Badge variant="neutral" fillStyle="subtle">
            {doneCount}/{todos.length}
          </Badge>
        </div>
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
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={filtered.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(filtered.map((t) => t.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'todos-export.csv',
              [
                { header: 'Task', accessor: 'text' },
                { header: 'Priority', accessor: 'priority' },
                { header: 'Completed', accessor: (t) => (t.done ? 'Yes' : 'No') }
              ],
              selectedTodos
            );
            showToast?.(`Exported ${selectedTodos.length} tasks as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('todos-export.json', selectedTodos);
            showToast?.(`Exported ${selectedTodos.length} tasks as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            await onUpdateState((draft) => {
              draft.todos = draft.todos.filter((t) => !selectedIds.includes(t.id));
            });
            showToast?.(`Deleted ${selectedIds.length} tasks.`);
            setSelectedIds([]);
          }}
          extraActions={
            <ActionButton
              size="S"
              isDisabled={selectedIds.length === 0}
              onPress={async () => {
                const markAsDone = filter !== 'done';
                await onUpdateState((draft) => {
                  for (const t of draft.todos) {
                    if (selectedIds.includes(t.id)) t.done = markAsDone;
                  }
                });
                showToast?.(`Updated ${selectedIds.length} tasks!`, 'positive');
                setSelectedIds([]);
              }}
            >
              <Text>{filter === 'done' ? 'Mark Active' : 'Mark Done'}</Text>
            </ActionButton>
          }
        />
      )}

      <form onSubmit={handleAdd} className={style({ display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' })}>
        <TextField
          aria-label="Add a task"
          placeholder="Add a task..."
          value={text}
          onChange={setText}
          styles={style({ flexGrow: 1, minWidth: { default: 0, sm: 180 } })}
        />
        <Picker
          aria-label="Task priority"
          selectedKey={priority}
          onSelectionChange={(k) => setPriority(String(k))}
          styles={style({ width: 96 })}
        >
          <PickerItem id="med">Med</PickerItem>
          <PickerItem id="high">High</PickerItem>
          <PickerItem id="low">Low</PickerItem>
        </Picker>
        <Picker
          aria-label="Repeat frequency"
          selectedKey={repeatFreq}
          onSelectionChange={(k) => setRepeatFreq(String(k))}
          styles={style({ width: 120 })}
        >
          <PickerItem id="none">One-time</PickerItem>
          {RECURRING_FREQUENCIES.map((f) => (
            <PickerItem key={f.id} id={f.id}>
              {f.label}
            </PickerItem>
          ))}
        </Picker>
        <Button type="submit" variant="accent" aria-label="Add task">
          <Add />
        </Button>
      </form>

      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
        <SegmentedControl
          aria-label="Filter tasks"
          selectedKey={filter}
          onSelectionChange={(k) => {
            setFilter(String(k));
            setSelectedIds([]);
          }}
        >
          <SegmentedControlItem id="active">Active</SegmentedControlItem>
          <SegmentedControlItem id="done">Done</SegmentedControlItem>
          <SegmentedControlItem id="recurring">Recurring ({recurringTasks.length})</SegmentedControlItem>
        </SegmentedControl>
        {doneCount > 0 && (
          <ActionButton
            isQuiet
            size="S"
            onPress={() =>
              requestDelete({
                title: `Clear ${doneCount} completed ${doneCount === 1 ? 'task' : 'tasks'}?`,
                message: 'Completed tasks will be permanently removed from your list.',
                confirmLabel: 'Clear Completed',
                onConfirm: () =>
                  onUpdateState((draft) => {
                    draft.todos = draft.todos.filter((t) => !t.done);
                  })
              })
            }
          >
            Clear done
          </ActionButton>
        )}
      </div>

      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
        {filter === 'recurring' ? (
          recurringTasks.length === 0 ? (
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                No recurring schedules yet. Pick Daily, Weekly, or Monthly above when adding a task!
              </Text>
            </div>
          ) : (
            recurringTasks.map((rule) => (
              <div
                key={rule.id}
                className={style({
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingX: 12,
                  paddingY: 8,
                  borderRadius: 'lg',
                  backgroundColor: 'layer-1',
                  flexWrap: 'wrap'
                })}
              >
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                  <Refresh />
                  <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                    <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                      <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{rule.text}</Text>
                      <Badge variant="informative" fillStyle="subtle" size="S">
                        {rule.frequency}
                      </Badge>
                      <Badge variant={rule.active ? 'positive' : 'neutral'} fillStyle="subtle" size="S">
                        {rule.active ? `Next: ${rule.nextDueDate}` : 'Paused'}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className={style({ display: 'flex', gap: 4, alignItems: 'center' })}>
                  <ActionButton
                    size="S"
                    onPress={async () => {
                      await onUpdateState((draft) => {
                        const target = (draft.recurringTasks || []).find((x) => x.id === rule.id);
                        if (!target) return;
                        draft.todos.unshift({
                          id: makeId('todo'),
                          text: target.text,
                          priority: target.priority || 'med',
                          done: false,
                          recurringId: target.id,
                          recurringFrequency: target.frequency,
                          createdAt: Date.now()
                        });
                        target.lastGeneratedAt = Date.now();
                        target.nextDueDate = addFrequencyToIso(todayIsoDate(0), target.frequency);
                      });
                      showToast?.('Generated task now!', 'positive');
                    }}
                  >
                    Generate Now
                  </ActionButton>
                  <ActionButton
                    size="S"
                    onPress={() =>
                      onUpdateState((draft) => {
                        const target = (draft.recurringTasks || []).find((x) => x.id === rule.id);
                        if (target) target.active = !target.active;
                      })
                    }
                  >
                    {rule.active ? 'Pause' : 'Resume'}
                  </ActionButton>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label={`Delete recurring rule ${rule.text}`}
                    onPress={() =>
                      requestDelete({
                        title: `Delete recurring schedule "${rule.text}"?`,
                        message: `Stop generating this ${rule.frequency} task? Existing generated tasks remain unchanged.`,
                        confirmLabel: 'Delete Schedule',
                        onConfirm: () =>
                          onUpdateState((draft) => {
                            draft.recurringTasks = (draft.recurringTasks || []).filter((x) => x.id !== rule.id);
                          })
                      })
                    }
                  >
                    <Delete />
                  </ActionButton>
                </div>
              </div>
            ))
          )
        ) : filtered.length === 0 ? (
          <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              {todos.length === 0
                ? 'No tasks yet. Add your first win above.'
                : filter === 'done'
                  ? 'No completed tasks yet.'
                  : 'All caught up! Add a task above or check Done.'}
            </Text>
          </div>
        ) : (
          filtered.map((t) => (
            <div
              key={t.id}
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
              {selectMode ? (
                <Checkbox
                  isSelected={selectedIds.includes(t.id)}
                  onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, t.id))}
                  styles={style({ flexGrow: 1 })}
                >
                  {t.text}
                </Checkbox>
              ) : (
                <Checkbox
                  isSelected={Boolean(t.done)}
                  onChange={(checked) =>
                    onUpdateState((draft) => {
                      const target = draft.todos.find((x) => x.id === t.id);
                      if (target) target.done = checked;
                    })
                  }
                  styles={style({ flexGrow: 1 })}
                >
                  {t.text}
                </Checkbox>
              )}
              <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                {t.recurringFrequency && (
                  <Badge variant="informative" fillStyle="subtle" size="S">
                    {t.recurringFrequency}
                  </Badge>
                )}
                <StatusLight variant={PRIORITY_VARIANT[t.priority] || 'notice'} />
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Delete ${t.text}`}
                  onPress={() =>
                    requestDelete({
                      title: 'Delete task?',
                      message: `Permanently delete "${t.text}"?`,
                      confirmLabel: 'Delete Task',
                      onConfirm: () =>
                        onUpdateState((draft) => {
                          draft.todos = draft.todos.filter((x) => x.id !== t.id);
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
      {confirmDialog}
    </article>
  );
}
