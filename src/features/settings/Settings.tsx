import { FiSun, FiMoon, FiMonitor, FiGlobe } from 'react-icons/fi';
import { config, useWorkspace } from '../../app/context';
import { APP_VERSION } from '../../core/version';
import { PageHeading } from '../../components/shared';
import { BrandingSettings } from './BrandingSettings';
import { PublicDemoSettings } from './PublicDemoSettings';
export function Settings() {
  const { t, theme, setTheme, locale, setLocale } = useWorkspace();
  const themes = [
    { value: 'light', icon: FiSun },
    { value: 'dark', icon: FiMoon },
    { value: 'system', icon: FiMonitor },
  ] as const;
  return (
    <>
      <PageHeading title={t('settings')} />
      <div className="settings-stack">
        <section className="surface panel">
          <div className="panel-heading">
            <h2>{t('appearance')}</h2>
          </div>
          <div className="option-grid">
            {themes.map((item) => (
              <button
                key={item.value}
                className={`setting-option ${theme === item.value ? 'selected' : ''}`}
                aria-pressed={theme === item.value}
                onClick={() => setTheme(item.value)}
              >
                <item.icon />
                <strong>{t(item.value)}</strong>
              </button>
            ))}
          </div>
        </section>
        <section className="surface panel">
          <div className="panel-heading">
            <h2>{t('language')}</h2>
          </div>
          <div className="option-grid languages">
            {(['en', 'ar'] as const).map((value) => (
              <button
                key={value}
                aria-pressed={locale === value}
                className={`setting-option ${locale === value ? 'selected' : ''}`}
                onClick={() => setLocale(value)}
              >
                <FiGlobe />
                <strong>{t(value === 'en' ? 'english' : 'arabic')}</strong>
              </button>
            ))}
          </div>
        </section>
        <BrandingSettings />
        <PublicDemoSettings />
        <section className="surface panel">
          <div className="panel-heading">
            <h2>{t('about')}</h2>
          </div>
          <div className="settings-detail">
            <span>{t('version')}</span>
            <strong>{APP_VERSION}</strong>
          </div>
          <div className="settings-detail">
            <span>{t('provider')}</span>
            <strong>{config.dataMode}</strong>
          </div>
        </section>
      </div>
    </>
  );
}
