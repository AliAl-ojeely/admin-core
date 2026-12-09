import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { FiCheck, FiChevronDown } from 'react-icons/fi';
export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}
export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  above = false,
}: {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  above?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const visible = open && !disabled && options.length > 0;
  useEffect(() => {
    if (!visible) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [visible]);
  useEffect(() => {
    if (!visible || !panel.current) return;
    const item = document.getElementById(`${id}-${active}`);
    if (!item) return;
    const bounds = panel.current.getBoundingClientRect(),
      row = item.getBoundingClientRect();
    if (row.top < bounds.top) panel.current.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) panel.current.scrollTop += row.bottom - bounds.bottom;
  }, [visible, id, active]);
  const show = () => {
    setActive(selected);
    setOpen(true);
  };
  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  };
  function key(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape' && visible) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (!visible) {
        show();
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') choose(active);
      else
        setActive((index) =>
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? options.length - 1
              : Math.max(
                  0,
                  Math.min(options.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)),
                ),
        );
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const index = options.findIndex((option) =>
        option.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
      );
      if (index >= 0) {
        event.preventDefault();
        if (visible) setActive(index);
        else choose(index);
      }
    }
  }
  return (
    <div className={`gad-select ${above ? 'gad-select-above' : ''}`} ref={root}>
      <button
        type="button"
        role="combobox"
        className="gad-select-trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={visible}
        aria-controls={visible ? `${id}-list` : undefined}
        aria-activedescendant={visible ? `${id}-${active}` : undefined}
        disabled={disabled || options.length === 0}
        onBlur={() => setOpen(false)}
        onClick={() => (visible ? setOpen(false) : show())}
        onKeyDown={key}
      >
        <span>{options[selected]?.label ?? ''}</span>
        <FiChevronDown aria-hidden="true" />
      </button>
      {visible && (
        <div
          ref={panel}
          className="gad-option-panel"
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
        >
          {options.map((option, index) => (
            <div
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={option.value === value}
              className={`gad-option ${index === active ? 'is-active' : ''}`}
              onPointerMove={(event) => {
                if (event.pointerType === 'mouse') setActive(index);
              }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {option.value === value && <FiCheck aria-hidden="true" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
