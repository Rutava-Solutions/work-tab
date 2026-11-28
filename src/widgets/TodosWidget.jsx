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
  TextField
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Add from '@react-spectrum/s2/icons/Add';
import CheckBoxIcon from '@react-spectrum/s2/icons/CheckBox';
import Delete from '@react-spectrum/s2/icons/Delete';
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

export function TodosWidget({ state, onUpdateState, fullPage = false }) {
  const [filter, setFilter] = useState('active');
  const [text, setText] = useState('');
  const [priority, setPriority] = useState('med');

  const todos = state.todos || [];
  const doneCount = todos.filter((t) => t.done).length;
  const filtered = todos.filter((t) => (filter === 'done' ? t.done : !t.done));

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    await onUpdateState((draft) => {
      draft.todos.unshift({
        id: makeId('todo'),
        text: trimmed,
        priority,
        done: false,
        createdAt: Date.now()
      });
    });
    setText('');
  };

  return (
    <article aria-label="To-do list" className={fullPage ? todoCardFull : todoCardCompact}>
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <CheckBoxIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>To-Do List</Text>
        </div>
        <Badge variant="neutral" fillStyle="subtle">
          {doneCount}/{todos.length}
        </Badge>
      </div>

      <form onSubmit={handleAdd} className={style({ display: 'flex', gap: 8, alignItems: 'end' })}>
        <TextField
          aria-label="Add a task"
          placeholder="Add a task..."
          value={text}
          onChange={setText}
          styles={style({ flexGrow: 1 })}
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
        <Button type="submit" variant="accent" aria-label="Add task">
          <Add />
        </Button>
      </form>

      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
        <SegmentedControl
          aria-label="Filter tasks"
          selectedKey={filter}
          onSelectionChange={(k) => setFilter(String(k))}
        >
          <SegmentedControlItem id="active">Active</SegmentedControlItem>
          <SegmentedControlItem id="done">Done</SegmentedControlItem>
        </SegmentedControl>
        {doneCount > 0 && (
          <ActionButton
            isQuiet
            size="S"
            onPress={() =>
              onUpdateState((draft) => {
                draft.todos = draft.todos.filter((t) => !t.done);
              })
            }
          >
            Clear done
          </ActionButton>
        )}
      </div>

      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
        {filtered.length === 0 ? (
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
              <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
                <StatusLight variant={PRIORITY_VARIANT[t.priority] || 'notice'} />
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label={`Delete ${t.text}`}
                  onPress={() =>
                    onUpdateState((draft) => {
                      draft.todos = draft.todos.filter((x) => x.id !== t.id);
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
    </article>
  );
}
