import { FiCheck, FiRotateCcw } from 'react-icons/fi';
import { config, useWorkspace } from '../../app/context';
import { useBranding } from '../../app/branding';
import { accentIds, accentPalettes } from '../../core/branding/palette';
import { BrandMark } from '../../components/BrandMark';

export function BrandingSettings() {
  const { t, resolvedTheme } = useWorkspace();
  const { accent, setAccent, resetAccent, storageError } = useBranding();
  return (
    <section className="surface panel" aria-labelledby="branding-title">
      <div className="panel-heading">
        <h2 id="branding-title">{t('brandingTitle')}</h2>
      </div>
      <div className="brand-preview" data-testid="brand-preview">
        <BrandMark />
        <strong>{config.name}</strong>
      </div>
      <div className="accent-heading">
        <h3>{t('accentColor')}</h3>
        {config.allowAccentCustomization && (
          <button type="button" className="button secondary small" onClick={resetAccent}>
            <FiRotateCcw aria-hidden="true" />
            {t('resetAccent')}
          </button>
        )}
      </div>
      {config.allowAccentCustomization ? (
        <div className="accent-options" role="group" aria-label={t('accentColor')}>
          {accentIds.map((id) => (
            <button
              key={id}
              type="button"
              className={`accent-option${accent === id ? ' selected' : ''}`}
              aria-pressed={accent === id}
              onClick={() => setAccent(id)}
            >
              <span
                className="accent-sample"
                style={{
                  backgroundColor: accentPalettes[id][resolvedTheme].primary,
                  color: resolvedTheme === 'dark' ? '#111111' : '#ffffff',
                }}
                aria-hidden="true"
              >
                {accent === id && <FiCheck />}
              </span>
              <span>{t(id)}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="muted">
          {t('accentLocked')} · {t(accent)}
        </p>
      )}
      {storageError && (
        <p className="failure" role="alert">
          {t('accentStorageFailed')}
        </p>
      )}
    </section>
  );
}
