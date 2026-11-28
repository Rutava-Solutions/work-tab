import React from 'react';
import { ActionButton, Badge, Button, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Delete from '@react-spectrum/s2/icons/Delete';
import Download from '@react-spectrum/s2/icons/Download';
import SelectAllItems from '@react-spectrum/s2/icons/SelectAllItems';
import { useConfirmDelete } from './ConfirmDeleteDialog.jsx';

/**
 * Shared contextual bulk-action toolbar rendered at the top of any section
 * when Multi-Select mode is enabled.
 */
export function BulkActionBar({
  totalCount,
  selectedIds,
  onSelectAll,
  onClearSelection,
  onExitSelectMode,
  onExportCsv,
  onExportJson,
  onDeleteSelected,
  extraActions = null
}) {
  const { confirmDialog, requestDelete } = useConfirmDelete();
  const count = selectedIds.length;
  const allSelected = totalCount > 0 && count === totalCount;

  return (
    <>
    <div
      role="region"
      aria-label="Bulk selection actions"
      className={style({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        paddingX: 12,
        paddingY: 8,
        borderRadius: 'lg',
        backgroundColor: 'layer-1',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-300'
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
        <ActionButton
          size="S"
          onPress={allSelected ? onClearSelection : onSelectAll}
          isDisabled={totalCount === 0}
        >
          <SelectAllItems />
          <Text>{allSelected ? 'Deselect All' : `Select All (${totalCount})`}</Text>
        </ActionButton>
        <Badge variant={count > 0 ? 'accent' : 'neutral'} fillStyle="subtle" size="S">
          {count} selected
        </Badge>
      </div>

      <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
        {extraActions}

        {onExportCsv && (
          <ActionButton size="S" isDisabled={count === 0} onPress={onExportCsv}>
            <Download />
            <Text>CSV</Text>
          </ActionButton>
        )}

        {onExportJson && (
          <ActionButton size="S" isDisabled={count === 0} onPress={onExportJson}>
            <Download />
            <Text>JSON</Text>
          </ActionButton>
        )}

        {onDeleteSelected && (
          <Button
            variant="negative"
            size="S"
            isDisabled={count === 0}
            onPress={() =>
              requestDelete({
                title: `Delete ${count} selected ${count === 1 ? 'item' : 'items'}?`,
                message: `This will permanently remove ${count} selected ${count === 1 ? 'item' : 'items'} from local storage. This action cannot be undone.`,
                confirmLabel: `Delete (${count})`,
                onConfirm: onDeleteSelected
              })
            }
          >
            <Delete />
            <Text>Delete ({count})</Text>
          </Button>
        )}

        <ActionButton isQuiet size="S" onPress={onExitSelectMode}>
          Done
        </ActionButton>
      </div>
    </div>
    {confirmDialog}
    </>
  );
}
