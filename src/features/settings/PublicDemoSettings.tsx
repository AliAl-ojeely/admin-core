import { useState } from 'react';
import { useWorkspace } from '../../app/context';
import { Failure, Modal } from '../../components/shared';
import { can } from '../../core/model';

export function PublicDemoSettings() {
  const { t, identity, resetSampleData } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<unknown>(null);
  if (!resetSampleData) return null;
  const reset = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await resetSampleData();
      setOpen(false);
      setDone(true);
    } catch (issue) {
      setError(issue);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="surface panel">
      <div className="panel-heading">
        <h2>{t('publicDemoTitle')}</h2>
      </div>
      <p className="dialog-text">{t('publicDemoNotice')}</p>
      {can(identity, 'users:write') && (
        <button
          className="button secondary"
          onClick={() => {
            setDone(false);
            setError(null);
            setOpen(true);
          }}
        >
          {t('resetDemoData')}
        </button>
      )}
      {done && <p role="status">{t('resetDemoDone')}</p>}
      {open && (
        <Modal title={t('resetDemoData')} busy={busy} onClose={() => setOpen(false)}>
          <p className="dialog-text">{t('resetDemoConfirm')}</p>
          {error !== null && <Failure error={error} />}
          <div className="modal-actions">
            <button
              className="button secondary"
              disabled={busy}
              autoFocus
              onClick={() => setOpen(false)}
            >
              {t('cancel')}
            </button>
            <button className="button danger" disabled={busy} onClick={() => void reset()}>
              {t(busy ? 'loading' : 'resetDemoData')}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
