import { preferenceStorage } from '../../app/storage';
import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiShield,
  FiArrowUpRight,
  FiActivity,
  FiSliders,
  FiMove,
} from 'react-icons/fi';
import { config, useWorkspace } from '../../app/context';
import { useModuleScope } from '../../app/useModuleScope';
import { accessibleModules, modules } from '../../core/modules/registry';
import { useResource } from '../../app/useResource';
import { Empty, Failure, Loading, PageHeading } from '../../components/shared';
import { summarizeUsers } from '../../core/analytics';
import {
  layoutStorageKey,
  moveWidget,
  readWidgetLayout,
  saveWidgetLayout,
  visibleWidgets,
  widgetCatalog,
} from '../../core/widgets/layout';
import type { WidgetId, WidgetLayout } from '../../core/widgets/layout';
import { JoinedAccountsChart, UserRolesChart } from './DashboardCharts';
import { WidgetEditor } from './widgets/WidgetEditor';

export function Dashboard() {
  const { identity, providerMode } = useWorkspace();
  if (!identity) return null;
  const storageKey = layoutStorageKey(providerMode, identity.id, config.name, config.apiBasePath);
  // Remount for a different account/provider so drafts cannot leak across sessions.
  return <DashboardWorkspace key={storageKey} storageKey={storageKey} />;
}

function DashboardWorkspace({ storageKey }: { storageKey: string }) {
  const { t, locale, identity, data } = useWorkspace();
  const visible = accessibleModules(modules, useModuleScope());
  const usersModule = visible.find((module) => module.id === 'users');
  const activityModule = visible.find((module) => module.id === 'activity');
  const [saved, setSaved] = useState(() => readWidgetLayout(preferenceStorage, storageKey));
  const [draft, setDraft] = useState<WidgetLayout | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [dragged, setDragged] = useState<WidgetId | null>(null);
  const [dropTarget, setDropTarget] = useState<WidgetId | null>(null);
  const dragId = useRef<WidgetId | null>(null);
  const customizeButton = useRef<HTMLButtonElement>(null);
  const editorStart = useRef<HTMLDivElement>(null);
  const loader = useCallback(async () => {
    const [users, activity] = await Promise.all([data.listUsers(), data.listActivity()]);
    return { users, activity };
  }, [data]);
  const resource = useResource(loader);
  const counts = resource.data;
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const summary = summarizeUsers(counts?.users ?? []);
  const layout = draft ?? saved;
  const displayed = visibleWidgets(layout);
  function clearDrag() {
    dragId.current = null;
    setDragged(null);
    setDropTarget(null);
  }
  function finish() {
    clearDrag();
    setDraft(null);
    setSaveFailed(false);
    customizeButton.current?.focus();
  }
  function save() {
    if (!draft) return;
    if (!saveWidgetLayout(preferenceStorage, storageKey, draft)) {
      setSaveFailed(true);
      return;
    }
    setSaved(draft);
    finish();
  }
  const card = (
    label: 'totalUsers' | 'activeUsers' | 'inactiveUsers' | 'administrators',
    value: number,
    Icon: typeof FiUsers,
    kind: string,
  ) => (
    <article className="surface stat">
      <div className="stat-top">
        <span>{t(label)}</span>
        <span className={`stat-icon ${kind}`}>
          <Icon aria-hidden="true" />
        </span>
      </div>
      <strong>{number.format(value)}</strong>
    </article>
  );
  const views: Record<WidgetId, ReactNode> = {
    total: card('totalUsers', summary.total, FiUsers, 'blue'),
    active: card('activeUsers', summary.active, FiUserCheck, 'green'),
    inactive: card('inactiveUsers', summary.inactive, FiUserX, 'neutral'),
    administrators: card('administrators', summary.administrators, FiShield, 'purple'),
    joined: <JoinedAccountsChart users={counts?.users ?? []} />,
    roles: <UserRolesChart administrators={summary.administrators} viewers={summary.viewers} />,
    activity: (
      <section className="surface panel activity-panel">
        <div className="panel-heading module-panel-heading">
          <h2>{t('recentActivity')}</h2>
          {activityModule && (
            <Link className="button secondary small" to={activityModule.path}>
              {t('viewAllActivity')}
            </Link>
          )}
        </div>
        {counts?.activity.length ? (
          <div className="activity-list">
            {counts.activity.slice(0, 5).map((item) => (
              <div className="activity" key={item.id}>
                <span className="activity-icon">
                  <FiActivity aria-hidden="true" />
                </span>
                <div>
                  <strong>
                    {t(item.action)} · <bdi>{item.subject}</bdi>
                  </strong>
                  <small>{date.format(new Date(item.at))}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty title={t('noActivity')} />
        )}
      </section>
    ),
  };
  return (
    <>
      <PageHeading
        title={
          <>
            {t('welcome')}
            {locale === 'ar' ? '، ' : ', '}
            <bdi>{identity?.name.split(' ')[0] ?? ''}</bdi>
          </>
        }
        action={
          <div className="dashboard-actions">
            {usersModule && (
              <Link className="button secondary" to={usersModule.path}>
                {t('viewUsers')}
                <FiArrowUpRight className="direction-icon" />
              </Link>
            )}
            <button
              ref={customizeButton}
              type="button"
              className="button secondary"
              aria-expanded={draft !== null}
              aria-controls="dashboard-widget-editor"
              onClick={() => {
                if (draft) finish();
                else {
                  setDraft(saved);
                  setSaveFailed(false);
                  requestAnimationFrame(() => editorStart.current?.focus());
                }
              }}
            >
              <FiSliders aria-hidden="true" />
              {t('customizeDashboard')}
            </button>
          </div>
        }
      />
      <div id="dashboard-widget-editor" ref={editorStart} tabIndex={-1}>
        {draft && (
          <WidgetEditor
            layout={draft}
            onChange={setDraft}
            onSave={save}
            onCancel={finish}
            saveFailed={saveFailed}
          />
        )}
      </div>
      {resource.error !== null ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : resource.loading || !counts ? (
        <Loading />
      ) : displayed.length === 0 ? (
        <section className="surface panel">
          <Empty title={t('noVisibleWidgets')} description={t('noVisibleWidgetsDesc')} />
        </section>
      ) : (
        <div
          className={`dashboard-widget-grid ${draft ? 'is-editing' : ''}`}
          data-testid="widget-grid"
        >
          {displayed.map((id) => {
            const widget = widgetCatalog.find((item) => item.id === id)!;
            return (
              <div
                key={id}
                data-widget-id={id}
                className={`dashboard-widget widget-${widget.span}${dragged === id ? ' is-dragged' : ''}${dropTarget === id && dragged !== id ? ' is-drop-target' : ''}`}
                onDragOver={(event) => {
                  if (draft && dragId.current && dragId.current !== id) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    setDropTarget(id);
                  }
                }}
                onDragLeave={(event) => {
                  if (
                    !(event.relatedTarget instanceof Node) ||
                    !event.currentTarget.contains(event.relatedTarget)
                  )
                    setDropTarget((current) => (current === id ? null : current));
                }}
                onDrop={(event) => {
                  const source = dragId.current;
                  if (!draft || !source) return;
                  event.preventDefault();
                  setDraft((current) => (current ? moveWidget(current, source, id) : current));
                  clearDrag();
                }}
              >
                {draft && (
                  <div className="widget-drag-strip">
                    <span>{t(widget.title)}</span>
                    <span
                      className="widget-drag-handle"
                      draggable="true"
                      data-testid={`drag-widget-${id}`}
                      title={t('dragWidgetHint')}
                      onDragStart={(event) => {
                        dragId.current = id;
                        event.dataTransfer.setData('text/plain', id);
                        event.dataTransfer.effectAllowed = 'move';
                        setDragged(id);
                      }}
                      onDragEnd={clearDrag}
                    >
                      <FiMove aria-hidden="true" />
                    </span>
                  </div>
                )}
                {views[id]}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
