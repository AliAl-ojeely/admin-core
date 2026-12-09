import { useEffect, useId, useRef, useState } from 'react';
import { FiChevronDown, FiColumns } from 'react-icons/fi';
export function ColumnMenu({
  label,
  columns,
  hidden,
  onToggle,
}: {
  label: string;
  columns: readonly { id: string; label: string; required?: boolean }[];
  hidden: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  return (
    <div
      className="gad-column-menu"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="gad-select-trigger"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <FiColumns aria-hidden="true" />
        <span>{label}</span>
        <FiChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="gad-option-panel gad-column-panel" id={id} role="group" aria-label={label}>
          {columns.map((col) => (
            <label className="gad-column-option" key={col.id}>
              <input
                type="checkbox"
                checked={!hidden.has(col.id)}
                disabled={col.required}
                onChange={() => onToggle(col.id)}
              />
              {col.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
