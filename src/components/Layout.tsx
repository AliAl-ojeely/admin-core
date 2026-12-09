import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FiMenu, FiMoon, FiSun, FiLogOut, FiChevronsLeft, FiX } from 'react-icons/fi';
import { accessibleModules, moduleForPath, modules } from '../core/modules/registry';
import { moduleViews } from '../app/moduleViews';
import { useModuleScope } from '../app/useModuleScope';
import { config, useWorkspace } from '../app/context';
import { preferenceStorage } from '../app/storage';
import { readPreference, writePreference } from '../core/preferences';
import { Avatar } from './shared';
import { BrandMark } from './BrandMark';

const sidebarPreference = 'general-admin.preferences.sidebarCollapsed';

export function Layout() {
  const { t, identity, resolvedTheme, setTheme, signOut, providerMode } = useWorkspace();
  const [collapsed, setCollapsed] = useState(
    () => readPreference(preferenceStorage, sidebarPreference) === 'true',
  );
  const [mobile, setMobile] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    writePreference(preferenceStorage, sidebarPreference, String(collapsed));
  }, [collapsed]);
  useEffect(() => {
    setMobile(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!mobile) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobile(false);
        menuButton.current?.focus();
      }
    };
    const breakpoint = matchMedia('(max-width: 800px)');
    const resize = () => {
      if (!breakpoint.matches) setMobile(false);
    };
    window.addEventListener('keydown', close);
    breakpoint.addEventListener('change', resize);
    return () => {
      window.removeEventListener('keydown', close);
      breakpoint.removeEventListener('change', resize);
    };
  }, [mobile]);
  const visible = accessibleModules(modules, useModuleScope());
  const current = moduleForPath(visible, location.pathname);
  const sidebarLabel = t(collapsed ? 'expandSidebar' : 'collapseSidebar');
  if (!identity) return null;
  return (
    <div className={`workspace ${collapsed ? 'collapsed' : ''}`}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {t('skipToContent')}
      </a>
      {mobile && (
        <button
          className="mobile-scrim"
          aria-label={t('closeMenu')}
          onClick={() => {
            setMobile(false);
            menuButton.current?.focus();
          }}
        />
      )}
      <aside className={`sidebar ${mobile ? 'mobile-open' : ''}`}>
        <div className="brand">
          <BrandMark />
          <div className="brand-copy">
            <strong>{config.name}</strong>
          </div>
          <button
            className="icon-button mobile-close"
            aria-label={t('closeMenu')}
            onClick={() => {
              setMobile(false);
              menuButton.current?.focus();
            }}
          >
            <FiX />
          </button>
        </div>
        <nav aria-label={t('workspace')} id="workspace-navigation">
          {visible.map((module) => {
            const Icon = moduleViews[module.id].Icon;
            return (
              <NavLink
                key={module.id}
                to={module.path}
                end
                aria-label={t(module.label)}
                title={t(module.label)}
                onClick={() => setMobile(false)}
              >
                <Icon aria-hidden="true" />
                <span>{t(module.label)}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <button
            type="button"
            className="icon-button collapse-button"
            title={sidebarLabel}
            aria-label={sidebarLabel}
            aria-expanded={!collapsed}
            aria-controls="workspace-navigation"
            onClick={() => setCollapsed((value) => !value)}
          >
            <FiChevronsLeft aria-hidden="true" />
          </button>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="header-start">
            <button
              ref={menuButton}
              className="icon-button mobile-menu"
              aria-label={t('openMenu')}
              aria-expanded={mobile}
              aria-controls="workspace-navigation"
              onClick={() => setMobile((value) => !value)}
            >
              <FiMenu />
            </button>
            <div className="breadcrumb">
              <strong>{current ? t(current.label) : t('pageMissing')}</strong>
            </div>
          </div>
          <div className="header-actions">
            <button
              className="icon-button"
              title={t('toggleTheme')}
              aria-label={t('toggleTheme')}
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            >
              {resolvedTheme === 'dark' ? <FiSun /> : <FiMoon />}
            </button>
            <div className="header-divider" />
            <div className="profile">
              <Avatar name={identity.name} />
              <div className="profile-copy">
                <strong>
                  <bdi>{identity.name}</bdi>
                </strong>
                <small>{t(identity.role)}</small>
              </div>
            </div>
            <button
              className="icon-button"
              title={t('signOut')}
              aria-label={t('signOut')}
              disabled={loggingOut}
              aria-busy={loggingOut}
              onClick={() => {
                setLogoutError(false);
                setLoggingOut(true);
                void signOut()
                  .then(
                    () => navigate('/login', { replace: true }),
                    () => setLogoutError(true),
                  )
                  .finally(() => setLoggingOut(false));
              }}
            >
              <FiLogOut />
            </button>
          </div>
        </header>
        <main ref={main} className="content" id="main-content" tabIndex={-1}>
          {logoutError && (
            <div className="failure" role="alert">
              {t('genericError')}
            </div>
          )}
          <div className="route-view" key={location.pathname} data-route={location.pathname}>
            <Outlet />
          </div>
        </main>
        <footer className="footer">
          <span>
            {t(
              config.publicDemo
                ? 'publicDemoNotice'
                : providerMode === 'demo'
                  ? 'demoNotice'
                  : 'restNotice',
            )}
          </span>
        </footer>
      </div>
    </div>
  );
}
