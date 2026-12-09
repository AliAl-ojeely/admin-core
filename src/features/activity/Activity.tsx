import { useCallback } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import { useWorkspace } from '../../app/context';
import { useResource } from '../../app/useResource';
import { PageHeading } from '../../components/shared';
import { DataTable } from '../../components/data/DataTable';
import type { TableColumn, TableFilter } from '../../components/data/DataTable';
import type { Activity } from '../../core/model';

export function ActivityPage() {
  const { data, t, locale } = useWorkspace();
  const loader = useCallback(() => data.listActivity(), [data]);
  const resource = useResource(loader);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const columns: TableColumn<Activity>[] = [
    {
      id: 'subject',
      label: t('activitySubject'),
      required: true,
      sortValue: (row) => row.subject,
      exportValue: (row) => row.subject,
      cell: (row) => (
        <strong>
          <bdi>{row.subject}</bdi>
        </strong>
      ),
    },
    {
      id: 'action',
      label: t('activityAction'),
      sortValue: (row) => t(row.action),
      exportValue: (row) => row.action,
      cell: (row) => <span className="tag">{t(row.action)}</span>,
    },
    {
      id: 'at',
      label: t('activityTime'),
      sortValue: (row) => Date.parse(row.at),
      exportValue: (row) => row.at,
      cell: (row) => <span className="muted nowrap">{date.format(new Date(row.at))}</span>,
    },
  ];
  const filters: TableFilter<Activity>[] = [
    {
      id: 'action',
      label: t('activityAction'),
      value: (row) => row.action,
      options: [
        { value: 'all', label: t('allActivityActions') },
        ...(['created', 'updated', 'deleted'] as const).map((action) => ({
          value: action,
          label: t(action),
        })),
      ],
    },
  ];
  return (
    <>
      <PageHeading
        title={t('activityLog')}
        action={
          <button
            type="button"
            className="button secondary"
            disabled={resource.loading}
            onClick={resource.reload}
          >
            <FiRefreshCw aria-hidden="true" />
            {t('refreshActivity')}
          </button>
        }
      />
      <DataTable
        rows={resource.data ?? []}
        rowId={(row) => row.id}
        rowLabel={(row) => row.subject}
        columns={columns}
        filters={filters}
        searchValues={(row) => [row.subject, t(row.action)]}
        searchLabel={t('searchActivity')}
        emptyTitle={t('noActivity')}
        initialSort="at"
        initialDirection="desc"
        filename="activity.csv"
        loading={resource.loading}
        error={resource.error}
        retry={resource.reload}
      />
    </>
  );
}
