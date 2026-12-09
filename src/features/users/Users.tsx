import { useCallback, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { useWorkspace } from '../../app/context';
import { useResource } from '../../app/useResource';
import { Avatar, PageHeading } from '../../components/shared';
import { DataTable } from '../../components/data/DataTable';
import type { TableColumn, TableFilter } from '../../components/data/DataTable';
import { can } from '../../core/model';
import type { User } from '../../core/model';
import { UserForm } from './UserForm';
import { DeleteDialog } from './DeleteDialog';
export function Users() {
  const { data, t, locale, identity } = useWorkspace();
  const writable = can(identity, 'users:write');
  const loader = useCallback(() => data.listUsers(), [data]);
  const resource = useResource(loader);
  const [dialog, setDialog] = useState<
    { kind: 'form'; user: User | null } | { kind: 'delete'; user: User } | null
  >(null);
  const formatDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const saved = () => {
    setDialog(null);
    resource.reload();
  };
  const columns: TableColumn<User>[] = [
    {
      id: 'name',
      label: t('name'),
      required: true,
      sortValue: (user) => user.name,
      exportValue: (user) => user.name,
      cell: (user) => (
        <div className="user-cell">
          <Avatar name={user.name} />
          <strong>{user.name}</strong>
        </div>
      ),
    },
    {
      id: 'email',
      label: t('email'),
      sortValue: (user) => user.email,
      exportValue: (user) => user.email,
      cell: (user) => (
        <span className="gad-email" dir="ltr">
          {user.email}
        </span>
      ),
    },
    {
      id: 'role',
      label: t('role'),
      sortValue: (user) => t(user.role),
      exportValue: (user) => user.role,
      cell: (user) => <span className="tag">{t(user.role)}</span>,
    },
    {
      id: 'status',
      label: t('status'),
      sortValue: (user) => t(user.status),
      exportValue: (user) => user.status,
      cell: (user) => (
        <span className={`status ${user.status}`}>
          <i />
          {t(user.status)}
        </span>
      ),
    },
    {
      id: 'joined',
      label: t('joined'),
      sortValue: (user) => Date.parse(user.createdAt),
      exportValue: (user) => user.createdAt,
      cell: (user) => (
        <span className="muted nowrap">{formatDate.format(new Date(user.createdAt))}</span>
      ),
    },
  ];
  if (writable)
    columns.push({
      id: 'actions',
      label: t('actions'),
      required: true,
      cell: (user) => (
        <div className="row-actions">
          <button
            className="icon-button"
            title={t('edit')}
            aria-label={`${t('edit')} ${user.name}`}
            onClick={() => setDialog({ kind: 'form', user })}
          >
            <FiEdit2 />
          </button>
          <button
            className="icon-button destructive"
            title={t('delete')}
            aria-label={`${t('delete')} ${user.name}`}
            onClick={() => setDialog({ kind: 'delete', user })}
          >
            <FiTrash2 />
          </button>
        </div>
      ),
    });
  const filters: TableFilter<User>[] = [
    {
      id: 'role',
      label: t('role'),
      value: (user) => user.role,
      options: [
        { value: 'all', label: t('allRoles') },
        { value: 'admin', label: t('admin') },
        { value: 'viewer', label: t('viewer') },
      ],
    },
    {
      id: 'status',
      label: t('status'),
      value: (user) => user.status,
      options: [
        { value: 'all', label: t('allStatuses') },
        { value: 'active', label: t('active') },
        { value: 'inactive', label: t('inactive') },
      ],
    },
  ];
  return (
    <>
      <PageHeading
        title={t('users')}
        action={
          writable ? (
            <button
              className="button primary"
              onClick={() => setDialog({ kind: 'form', user: null })}
            >
              <FiPlus />
              {t('addUser')}
            </button>
          ) : (
            <span className="tag">{t('readOnly')}</span>
          )
        }
      />
      <DataTable
        rows={resource.data ?? []}
        rowId={(user) => user.id}
        rowLabel={(user) => user.name}
        columns={columns}
        filters={filters}
        searchValues={(user) => [user.name, user.email]}
        searchLabel={t('search')}
        emptyTitle={t('noUsers')}
        emptyDescription={t('noUsersDesc')}
        initialSort="name"
        filename="users.csv"
        loading={resource.loading}
        error={resource.error}
        retry={resource.reload}
      />
      {dialog?.kind === 'form' && writable && (
        <UserForm user={dialog.user} onClose={() => setDialog(null)} onSaved={saved} />
      )}
      {dialog?.kind === 'delete' && writable && (
        <DeleteDialog user={dialog.user} onClose={() => setDialog(null)} onSaved={saved} />
      )}
    </>
  );
}
