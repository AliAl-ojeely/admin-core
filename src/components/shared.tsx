import { Component, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { FiAlertCircle, FiX, FiInbox } from 'react-icons/fi';
import { useWorkspace } from '../app/context';
import { errorKey } from '../core/i18n';
export function PageHeading({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Empty({ title, description }: { title: string; description?: string }) {
  return (
    <div className="empty">
      <FiInbox size={28} />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
    </div>
  );
}
export function Loading() {
  const { t } = useWorkspace();
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      {t('loading')}
    </div>
  );
}
export function Failure({ error, retry }: { error: unknown; retry?: () => void }) {
  const { t } = useWorkspace();
  return (
    <div className="failure" role="alert">
      <FiAlertCircle />
      <span>{t(errorKey(error))}</span>
      {retry && (
        <button className="button secondary small" onClick={retry}>
          {t('retry')}
        </button>
      )}
    </div>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" aria-hidden="true">
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()}
    </span>
  );
}
export function Modal({
  title,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);
  const { t } = useWorkspace();
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="modal-header">
        <h2 id="modal-title">{title}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t('cancel')}
          onClick={onClose}
          disabled={busy}
        >
          <FiX />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export class ErrorBoundary extends Component<
  {
    children: ReactNode;
  },
  {
    failed: boolean;
  }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="fatal">
        <h1>Application error</h1>
        <p>The workspace could not be loaded. Check your browser storage and configuration.</p>
        <button className="button primary" onClick={() => window.location.reload()}>
          Reload / إعادة التحميل
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
