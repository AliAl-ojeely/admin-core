import { useWorkspace } from '../../app/context';
import { PageHeading } from '../../components/shared';
import { permissionList, roleCan } from '../../core/model';
import type { Permission } from '../../core/model';
import type { MessageKey } from '../../core/i18n';
import { FiCheck, FiMinus } from 'react-icons/fi';

const labels: Record<Permission, MessageKey> = {
  'dashboard:read': 'permissionDashboardRead',
  'users:read': 'permissionUsersRead',
  'users:write': 'permissionUsersWrite',
  'settings:read': 'permissionSettingsRead',
};
export function AccessPage() {
  const { t } = useWorkspace();
  return (
    <>
      <PageHeading title={t('accessOverview')} description={t('accessOverviewDesc')} />
      <section className="surface table-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('permission')}</th>
                <th scope="col">{t('admin')}</th>
                <th scope="col">{t('viewer')}</th>
              </tr>
            </thead>
            <tbody>
              {permissionList.map((permission) => (
                <tr key={permission}>
                  <th scope="row">{t(labels[permission])}</th>
                  {(['admin', 'viewer'] as const).map((role) => {
                    const allowed = roleCan(role, permission);
                    return (
                      <td key={role}>
                        <span className="tag">
                          {allowed ? (
                            <FiCheck aria-hidden="true" />
                          ) : (
                            <FiMinus aria-hidden="true" />
                          )}
                          {t(allowed ? 'permissionAllowed' : 'permissionDenied')}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
