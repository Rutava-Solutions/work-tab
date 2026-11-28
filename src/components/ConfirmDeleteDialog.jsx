import React, { useCallback, useState } from 'react';
import {
  Button,
  Content,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  Text
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Delete from '@react-spectrum/s2/icons/Delete';

/**
 * Reusable confirmation dialog hook for all destructive delete actions.
 */
export function useConfirmDelete() {
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  const requestDelete = useCallback(({ title = 'Confirm Delete', message = 'Are you sure you want to delete this item? This action cannot be undone.', confirmLabel = 'Delete', onConfirm }) => {
    setPending({ title, message, confirmLabel, onConfirm });
  }, []);

  const handleConfirm = async () => {
    if (!pending?.onConfirm) {
      setPending(null);
      return;
    }
    setBusy(true);
    try {
      await pending.onConfirm();
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  const confirmDialog = (
    <DialogContainer onDismiss={() => !busy && setPending(null)}>
      {pending && (
        <Dialog size="S" role="alertdialog" isDismissible={!busy}>
          <Heading>{pending.title}</Heading>
          <Content>
            <div className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}>
              <Text styles={style({ font: 'body-sm' })}>{pending.message}</Text>
            </div>
          </Content>
          <Footer>
            <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
              <Button variant="secondary" isDisabled={busy} onPress={() => setPending(null)}>
                Cancel
              </Button>
              <Button variant="negative" isDisabled={busy} onPress={handleConfirm}>
                <Delete />
                <Text>{pending.confirmLabel || 'Delete'}</Text>
              </Button>
            </div>
          </Footer>
        </Dialog>
      )}
    </DialogContainer>
  );

  return { confirmDialog, requestDelete };
}
