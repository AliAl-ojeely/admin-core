import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  FiArrowDown,
  FiArrowUp,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiSearch,
  FiX,
} from 'react-icons/fi';
import { useWorkspace } from '../../app/context';
import {
  filterRows,
  paginate,
  selectedRows,
  sortRows,
  toCsv,
  toggleIds,
} from '../../core/table/engine';
import type { SortDirection, SortValue } from '../../core/table/engine';
import { SelectField } from '../forms/SelectField';
import { Empty, Failure, Loading } from '../shared';
import { ColumnMenu } from './ColumnMenu';
import { downloadCsv } from './download';
export interface TableColumn<T> {
  id: string;
  label: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => SortValue;
  exportValue?: (row: T) => string | number;
  required?: boolean;
}
export interface TableFilter<T> {
  id: string;
  label: string;
  options: readonly { value: string; label: string }[];
  value: (row: T) => string;
}
interface TableProps<T> {
  rows: readonly T[];
  rowId: (row: T) => string;
  rowLabel: (row: T) => string;
  columns: readonly TableColumn<T>[];
  filters?: readonly TableFilter<T>[];
  searchValues: (row: T) => string[];
  searchLabel: string;
  emptyTitle: string;
  emptyDescription?: string;
  initialSort: string;
  initialDirection?: SortDirection;
  filename: string;
  loading: boolean;
  error: unknown;
  retry: () => void;
}
function SelectionBox({
  label,
  checked,
  mixed = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  mixed?: boolean;
  onChange: (checked: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <input
      ref={ref}
      className="gad-checkbox"
      type="checkbox"
      aria-label={label}
      aria-checked={mixed ? 'mixed' : checked}
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}
const pageSizes = ['8', '16', '32'] as const;
export function DataTable<T>({
  rows,
  rowId,
  rowLabel,
  columns,
  filters = [],
  searchValues,
  searchLabel,
  emptyTitle,
  emptyDescription,
  initialSort,
  initialDirection = 'asc',
  filename,
  loading,
  error,
  retry,
}: TableProps<T>) {
  const { t, locale } = useWorkspace();
  const [query, setQuery] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ id: string; direction: SortDirection }>({
    id: initialSort,
    direction: initialDirection,
  });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState<(typeof pageSizes)[number]>('8');
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const visibleColumns = columns.filter((col) => col.required || !hidden.has(col.id));
  const sortColumn =
    visibleColumns.find((col) => col.id === sort.id && col.sortValue) ??
    visibleColumns.find((col) => col.sortValue);
  const direction = sortColumn?.id === sort.id ? sort.direction : 'asc';
  const matching = filterRows(
    rows,
    query,
    searchValues,
    filters.map((filter) => ({ selected: filterValues[filter.id] ?? 'all', value: filter.value })),
  );
  const ordered = sortColumn?.sortValue
    ? sortRows(matching, sortColumn.sortValue, direction, locale)
    : matching;
  const pagination = paginate(ordered, page, Number(size));
  const ids = pagination.rows.map(rowId);
  const picked = selectedRows(ordered, selected, rowId);
  const all = ids.length > 0 && ids.every((id) => selected.has(id));
  const mixed = !all && ids.some((id) => selected.has(id));
  const ready = !loading && error === null;
  const activeFilters =
    !!query.trim() || Object.values(filterValues).some((value) => value !== 'all');
  const num = new Intl.NumberFormat(locale);
  const exportColumns = visibleColumns.flatMap((col) =>
    col.exportValue ? [{ label: col.label, value: col.exportValue }] : [],
  );
  const resetSelection = () => {
    setPage(1);
    setSelected(new Set());
  };
  function exportRows() {
    if (!ready || !exportColumns.length) return;
    downloadCsv(filename, toCsv(picked.length ? picked : ordered, exportColumns));
  }
  return (
    <section className="surface table-panel gad-data-table">
      <div className="table-toolbar">
        <label className="search-field">
          <FiSearch aria-hidden="true" />
          <input
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              resetSelection();
            }}
          />
        </label>
        <div className="filters gad-table-controls">
          {filters.map((filter) => (
            <SelectField
              key={filter.id}
              label={filter.label}
              value={filterValues[filter.id] ?? 'all'}
              options={filter.options}
              onChange={(value) => {
                setFilterValues((current) => ({ ...current, [filter.id]: value }));
                resetSelection();
              }}
            />
          ))}
          <ColumnMenu
            label={t('columns')}
            columns={columns}
            hidden={hidden}
            onToggle={(id) =>
              setHidden((previous) => {
                const next = new Set(previous);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })
            }
          />
          <button
            type="button"
            className="button secondary gad-export"
            title={t('csvExportScope')}
            disabled={!ready || ordered.length === 0 || exportColumns.length === 0}
            onClick={exportRows}
          >
            <FiDownload aria-hidden="true" />
            {t('exportCsv')}
          </button>
          {activeFilters && (
            <button
              type="button"
              className="button secondary gad-reset"
              onClick={() => {
                setQuery('');
                setFilterValues({});
                resetSelection();
              }}
            >
              <FiX aria-hidden="true" />
              {t('clearFilters')}
            </button>
          )}
        </div>
      </div>
      {ready && picked.length > 0 && (
        <div className="gad-selection" role="status">
          <span>
            {num.format(picked.length)} {t('selectedRows')} · {t('exportSelectedHint')}
          </span>
          <button
            type="button"
            className="button secondary small"
            onClick={() => setSelected(new Set())}
          >
            {t('clearSelection')}
          </button>
        </div>
      )}
      {error !== null ? (
        <Failure error={error} retry={retry} />
      ) : loading ? (
        <Loading />
      ) : pagination.rows.length === 0 ? (
        <Empty title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col" className="gad-selection-cell">
                  <SelectionBox
                    label={t('selectPage')}
                    checked={all}
                    mixed={mixed}
                    onChange={(checked) =>
                      setSelected((current) => toggleIds(current, ids, checked))
                    }
                  />
                </th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={
                      sortColumn?.id === col.id
                        ? direction === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        className="table-sort"
                        aria-label={`${t('sortBy')} ${col.label}`}
                        onClick={() => {
                          setSort({
                            id: col.id,
                            direction:
                              sortColumn?.id === col.id && direction === 'asc' ? 'desc' : 'asc',
                          });
                          setPage(1);
                        }}
                      >
                        {col.label}
                        {sortColumn?.id === col.id ? (
                          direction === 'asc' ? (
                            <FiArrowUp aria-hidden="true" />
                          ) : (
                            <FiArrowDown aria-hidden="true" />
                          )
                        ) : (
                          <span className="gad-sort-indicator" aria-hidden="true">
                            ↕
                          </span>
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagination.rows.map((row) => (
                <tr key={rowId(row)} data-selected={selected.has(rowId(row)) ? 'true' : undefined}>
                  <td className="gad-selection-cell">
                    <SelectionBox
                      label={`${t('selectRow')} ${rowLabel(row)}`}
                      checked={selected.has(rowId(row))}
                      onChange={(checked) =>
                        setSelected((current) => toggleIds(current, [rowId(row)], checked))
                      }
                    />
                  </td>
                  {visibleColumns.map((col) => (
                    <td key={col.id}>{col.cell(row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="pagination">
        <span>
          {num.format(ready ? ordered.length : 0)} {t('results')} · {t('page')}{' '}
          {num.format(pagination.current)} {t('of')} {num.format(pagination.pages)}
        </span>
        <div className="gad-pagination-controls">
          <SelectField
            label={t('rowsPerPage')}
            value={size}
            options={pageSizes.map((value) => ({
              value,
              label: `${num.format(Number(value))} ${t('rowsPerPage')}`,
            }))}
            onChange={(value) => {
              setSize(value);
              setPage(1);
            }}
            above
            disabled={!ready}
          />
          <button
            type="button"
            className="button secondary small"
            disabled={!ready || pagination.current <= 1}
            onClick={() => setPage(pagination.current - 1)}
          >
            <FiChevronLeft className="direction-icon" />
            {t('previous')}
          </button>
          <button
            type="button"
            className="button secondary small"
            disabled={!ready || pagination.current >= pagination.pages}
            onClick={() => setPage(pagination.current + 1)}
          >
            {t('next')}
            <FiChevronRight className="direction-icon" />
          </button>
        </div>
      </div>
    </section>
  );
}
