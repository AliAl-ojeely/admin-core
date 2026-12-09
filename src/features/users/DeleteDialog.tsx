import { useState } from 'react';
import { useWorkspace } from '../../app/context';
import { Avatar, Failure, Modal } from '../../components/shared';
import type { User } from '../../core/model';

export function DeleteDialog({
  user,
  onClose,
  onSaved,
}: {
  user: User;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, data } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      await data.deleteUser(user.id);
      onSaved();
    } catch (issue) {
      setError(issue);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={t('deleteUser')} onClose={onClose} busy={busy}>
      <p className="dialog-text">{t('deleteConfirm')}</p>
      <div className="delete-account">
        <Avatar name={user.name} />
        <div>
          <strong>{user.name}</strong>
          <small dir="ltr">{user.email}</small>
        </div>
      </div>
      {error !== null && <Failure error={error} />}
      <div className="modal-actions">
        <button className="button secondary" disabled={busy} onClick={onClose} autoFocus>
          {t('cancel')}
        </button>
        <button className="button danger" disabled={busy} onClick={() => void remove()}>
          {t(busy ? 'loading' : 'delete')}
        </button>
      </div>
    </Modal>
  );
}
