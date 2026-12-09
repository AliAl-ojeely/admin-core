import { useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import { useWorkspace } from '../../app/context';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ChartCanvas } from '../../components/charts/ChartCanvas';
import { chartPaletteFor } from '../../components/charts/palette';
import { useBranding } from '../../app/branding';
import { groupUsersByJoinDate } from '../../core/analytics';
import type { JoinPeriod } from '../../core/analytics';
import type { User } from '../../core/model';

export function JoinedAccountsChart({ users }: { users: readonly User[] }) {
  const { t, locale, resolvedTheme } = useWorkspace();
  const reducedMotion = useReducedMotion();
  const [days, setDays] = useState<JoinPeriod>(30);
  const { accent } = useBranding();
  const palette = useMemo(() => chartPaletteFor(resolvedTheme, accent), [resolvedTheme, accent]);
  const buckets = useMemo(() => groupUsersByJoinDate(users, days), [users, days]);
  const number = new Intl.NumberFormat(locale);
  const labels = useMemo(() => {
    const dateFormat = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
    return buckets.map(({ date }) => dateFormat.format(date));
  }, [buckets, locale]);
  const values = useMemo(() => buckets.map(({ count }) => count), [buckets]);
  const total = values.reduce((sum, value) => sum + value, 0);
  const title = t('joinedAccounts');
  const configuration = useMemo<ChartConfiguration<'bar', number[], string>>(
    () => ({
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: title,
            data: values,
            backgroundColor: palette.primary,
            borderRadius: 3,
            maxBarThickness: 30,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: reducedMotion ? false : { duration: 420, easing: 'easeOutQuart' },
        locale,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          tooltip: {
            rtl: locale === 'ar',
            backgroundColor: palette.tooltip,
            titleColor: palette.tooltipText,
            bodyColor: palette.tooltipText,
            displayColors: false,
          },
        },
        scales: {
          x: {
            reverse: locale === 'ar',
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: palette.muted,
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: days === 7 ? 7 : 6,
            },
          },
          y: {
            beginAtZero: true,
            suggestedMax: 2,
            position: locale === 'ar' ? 'right' : 'left',
            border: { display: false },
            grid: { color: palette.grid },
            ticks: { color: palette.muted, precision: 0 },
          },
        },
      },
    }),
    [days, labels, locale, palette, reducedMotion, title, values],
  );
  return (
    <section className="surface panel chart-panel" aria-labelledby="joined-accounts-title">
      <div className="chart-heading">
        <h2 id="joined-accounts-title">{title}</h2>
        <div className="period-control" role="group" aria-label={t('dateRange')}>
          {([7, 30] as const).map((period) => (
            <button
              key={period}
              type="button"
              aria-pressed={days === period}
              onClick={() => setDays(period)}
            >
              {t(period === 7 ? 'last7Days' : 'last30Days')}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-summary">
        <strong data-testid="joined-total">{number.format(total)}</strong>
        <span>{t('currentAccountsInPeriod')}</span>
      </div>
      <div className="chart-frame bar-frame">
        <ChartCanvas
          configuration={configuration}
          reducedMotion={reducedMotion}
          label={`${title}: ${number.format(total)}. ${t(days === 7 ? 'last7Days' : 'last30Days')}`}
          testId="joined-chart"
        />
      </div>
      <details className="chart-data">
        <summary>{t('viewChartData')}</summary>
        <div className="chart-data-scroll">
          <table aria-label={title}>
            <thead>
              <tr>
                <th scope="col">{t('joined')}</th>
                <th scope="col">{t('users')}</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map(({ date, count }, index) => (
                <tr key={date.toISOString()}>
                  <td>{labels[index]}</td>
                  <td>{number.format(count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export function UserRolesChart({
  administrators,
  viewers,
}: {
  administrators: number;
  viewers: number;
}) {
  const { t, locale, resolvedTheme } = useWorkspace();
  const reducedMotion = useReducedMotion();
  const { accent } = useBranding();
  const palette = useMemo(() => chartPaletteFor(resolvedTheme, accent), [resolvedTheme, accent]);
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  const total = administrators + viewers;
  const labels = useMemo(() => [t('admin'), t('viewer')], [t]);
  const configuration = useMemo<ChartConfiguration<'doughnut', number[], string>>(
    () => ({
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: [administrators, viewers],
            backgroundColor: [palette.primary, palette.secondary],
            borderWidth: 0,
            hoverOffset: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: reducedMotion ? false : { duration: 420, easing: 'easeOutQuart' },
        locale,
        cutout: '76%',
        layout: { padding: 5 },
        plugins: {
          tooltip: {
            rtl: locale === 'ar',
            backgroundColor: palette.tooltip,
            titleColor: palette.tooltipText,
            bodyColor: palette.tooltipText,
          },
        },
      },
    }),
    [administrators, labels, locale, palette, reducedMotion, viewers],
  );
  return (
    <section className="surface panel chart-panel roles-panel" aria-labelledby="roles-chart-title">
      <div className="chart-heading">
        <h2 id="roles-chart-title">{t('userComposition')}</h2>
      </div>
      <div className="roles-visual">
        <div className="chart-frame doughnut-frame">
          {total > 0 ? (
            <ChartCanvas
              configuration={configuration}
              reducedMotion={reducedMotion}
              label={`${labels[0]}: ${number.format(administrators)}, ${labels[1]}: ${number.format(viewers)}`}
              testId="roles-chart"
            />
          ) : (
            <div className="empty-ring" aria-hidden="true" />
          )}
          <div className="doughnut-center" aria-hidden="true">
            <strong>{number.format(total)}</strong>
            <span>{t('users')}</span>
          </div>
        </div>
        <dl className="chart-legend" aria-label={t('userComposition')}>
          {[administrators, viewers].map((value, index) => (
            <div key={labels[index]}>
              <dt>
                <span
                  className={`chart-swatch ${index === 1 ? 'secondary-swatch' : ''}`}
                  aria-hidden="true"
                />
                {labels[index]}
              </dt>
              <dd>
                {number.format(value)} <span>· {percent.format(total ? value / total : 0)}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
