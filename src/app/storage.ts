import { publicDemoStorage } from '../core/publicDemo';
// All public demo preferences stay in the same isolated tab namespace as its records.
export function preferenceStorage() {
  return import.meta.env.MODE === 'public-demo'
    ? publicDemoStorage(sessionStorage, window.location.pathname)
    : localStorage;
}
