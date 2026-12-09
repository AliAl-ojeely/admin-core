import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
export function useAsyncForm<T extends object>(
  initial: T,
  save: (value: T) => Promise<unknown>,
  onSaved: () => void,
) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const lock = useRef(false);
  function setField<K extends keyof T>(key: K, value: T[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setError(null);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await save(values);
      onSaved();
    } catch (issue) {
      setError(issue);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { values, busy, error, setField, submit };
}
