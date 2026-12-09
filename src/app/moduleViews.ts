import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import { FiActivity, FiGrid, FiSettings, FiShield, FiUsers } from 'react-icons/fi';
import type { IconType } from 'react-icons';
import type { ModuleId } from '../core/modules/registry';

interface ModuleView {
  Page: LazyExoticComponent<ComponentType>;
  Icon: IconType;
}

// Register each UI binding once. App and Layout consume the same registry.
export const moduleViews: Record<ModuleId, ModuleView> = {
  dashboard: {
    Page: lazy(() =>
      import('../features/dashboard/Dashboard').then((module) => ({ default: module.Dashboard })),
    ),
    Icon: FiGrid,
  },
  users: {
    Page: lazy(() =>
      import('../features/users/Users').then((module) => ({ default: module.Users })),
    ),
    Icon: FiUsers,
  },
  activity: {
    Page: lazy(() =>
      import('../features/activity/Activity').then((module) => ({ default: module.ActivityPage })),
    ),
    Icon: FiActivity,
  },
  access: {
    Page: lazy(() =>
      import('../features/access/Access').then((module) => ({ default: module.AccessPage })),
    ),
    Icon: FiShield,
  },
  settings: {
    Page: lazy(() =>
      import('../features/settings/Settings').then((module) => ({ default: module.Settings })),
    ),
    Icon: FiSettings,
  },
};
