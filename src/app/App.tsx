import { Suspense, useState } from 'react';
import { HashRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { FiAlertTriangle } from 'react-icons/fi';
import type { ReactNode } from 'react';
import { WorkspaceProvider, config, useWorkspace } from './context';
import { BrandingProvider } from './branding';
import { homePath, moduleAccess, modules } from '../core/modules/registry';
import type { ModuleDefinition } from '../core/modules/registry';
import { useModuleScope } from './useModuleScope';
import { moduleViews } from './moduleViews';
import { translate } from '../core/i18n';
import { createProviders } from '../core/providers';
import { ErrorBoundary, Failure, Loading } from '../components/shared';
import { Layout } from '../components/Layout';
import { Login } from '../features/auth/Login';

function StatusPage({ denied = false, empty = false }: { denied?: boolean; empty?: boolean }) {
  const { t } = useWorkspace();
  const scope = useModuleScope();
  const home = homePath(modules, scope);
  return (
    <section className="surface status-page">
      <FiAlertTriangle size={32} aria-hidden="true" />
      <h1>{t(empty ? 'noModules' : denied ? 'accessDenied' : 'pageMissing')}</h1>
      <p>{t(empty ? 'noModulesDesc' : denied ? 'accessDesc' : 'missingDesc')}</p>
      {home !== null && (
        <Link to={home} className="button primary">
          {t('workspaceHome')}
        </Link>
      )}
    </section>
  );
}
function Guard() {
  const { identity, ready, sessionError, retrySession } = useWorkspace();
  if (sessionError !== null)
    return (
      <main className="fatal">
        <Failure error={sessionError} retry={retrySession} />
      </main>
    );
  if (!ready) return <Loading />;
  return identity ? <Outlet /> : <Navigate to="/login" replace />;
}
function ModuleGuard({ module, children }: { module: ModuleDefinition; children: ReactNode }) {
  const scope = useModuleScope();
  const access = moduleAccess(module, scope);
  if (access === 'allowed') return <Suspense fallback={<Loading />}>{children}</Suspense>;
  // The root is the workspace entry point, not a dead end when Overview is disabled.
  if (module.path === '/') {
    const home = homePath(modules, scope);
    return home !== null && home !== '/' ? <Navigate to={home} replace /> : <StatusPage empty />;
  }
  return <StatusPage denied={access === 'forbidden'} />;
}
function Application() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Guard />}>
          <Route element={<Layout />}>
            {modules.map((module) => {
              const Page = moduleViews[module.id].Page;
              return (
                <Route
                  key={module.id}
                  path={module.path}
                  caseSensitive
                  element={
                    <ModuleGuard module={module}>
                      <Page />
                    </ModuleGuard>
                  }
                />
              );
            })}
            <Route path="*" element={<StatusPage />} />
          </Route>
        </Route>
      </Routes>
    </HashRouter>
  );
}
function ConfiguredApp() {
  const [result] = useState(() => {
    if (config.unknownModules.length) return { providers: null };
    try {
      return {
        providers: createProviders(config, {
          sessionStorage: () => sessionStorage,
          localStorage: () => localStorage,
          origin: window.location.origin,
          pathname: window.location.pathname,
        }),
      };
    } catch {
      return { providers: null };
    }
  });
  if (!result.providers) {
    const invalidModules = config.unknownModules.length > 0;
    return (
      <main className="fatal" lang={config.locale} dir={config.locale === 'ar' ? 'rtl' : 'ltr'}>
        <FiAlertTriangle size={32} aria-hidden="true" />
        <h1>{translate(config.locale, invalidModules ? 'invalidModules' : 'unsupported')}</h1>
        <p>{translate(config.locale, invalidModules ? 'invalidModulesDesc' : 'unsupportedDesc')}</p>
        {invalidModules && (
          <p>
            <bdi>{config.unknownModules.join(', ')}</bdi>
          </p>
        )}
      </main>
    );
  }
  return (
    <WorkspaceProvider providers={result.providers}>
      <BrandingProvider>
        <Application />
      </BrandingProvider>
    </WorkspaceProvider>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <ConfiguredApp />
    </ErrorBoundary>
  );
}
