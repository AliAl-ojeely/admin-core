import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { FiArrowRight, FiShield, FiEye, FiMoon, FiSun } from 'react-icons/fi';
import { config, useWorkspace } from '../../app/context';
import type { Role } from '../../core/model';
import { Failure, Loading } from '../../components/shared';
import { BrandMark } from '../../components/BrandMark';

export function Login() {
  const {
    t,
    identity,
    ready,
    signIn,
    signInWithCredentials,
    providerMode,
    sessionError,
    sessionExpired,
    retrySession,
    locale,
    setLocale,
    resolvedTheme,
    setTheme,
  } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  if (identity) return <Navigate to="/" replace />;
  const demo = providerMode === 'demo';
  const enter = async (operation: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await operation();
      navigate('/', { replace: true });
    } catch (issue) {
      setError(issue);
    } finally {
      setPassword('');
      setBusy(false);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void enter(() => signInWithCredentials({ email, password }));
  };
  const enterDemo = (role: Role) => void enter(() => signIn(role));
  return (
    <main className="login-screen">
      <header className="login-topbar">
        <div className="hero-brand">
          <BrandMark />
          {config.name}
        </div>
        <div className="login-controls">
          <button
            className="button secondary small"
            onClick={() => setLocale(locale === 'en' ? 'ar' : 'en')}
          >
            {locale === 'en' ? 'العربية' : 'English'}
          </button>
          <button
            className="icon-button"
            aria-label={t('toggleTheme')}
            title={t('toggleTheme')}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            {resolvedTheme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>
        </div>
      </header>
      <section className="login-panel">
        <div className="surface login-form">
          <h1>{t(demo ? 'signIn' : 'accountSignIn')}</h1>
          {sessionError !== null ? (
            <Failure error={sessionError} retry={retrySession} />
          ) : !ready ? (
            <Loading />
          ) : (
            <>
              <p>{t(demo ? 'signInDesc' : 'accountSignInDesc')}</p>
              {sessionExpired && error === null && <Failure error={new Error('sessionExpired')} />}
              {error !== null && <Failure error={error} />}
              {demo ? (
                <>
                  {(['admin', 'viewer'] as const).map((role) => {
                    const Icon = role === 'admin' ? FiShield : FiEye;
                    return (
                      <button
                        key={role}
                        className="account-option"
                        disabled={busy}
                        onClick={() => enterDemo(role)}
                      >
                        <span className="account-icon">
                          <Icon aria-hidden="true" />
                        </span>
                        <span>
                          <strong>{t(role)}</strong>
                          <small>{t(role === 'admin' ? 'adminDesc' : 'viewerDesc')}</small>
                        </span>
                        <FiArrowRight className="direction-icon" aria-hidden="true" />
                      </button>
                    );
                  })}
                  <p className="login-note">
                    {t(config.publicDemo ? 'publicDemoNotice' : 'demoNotice')}
                  </p>
                </>
              ) : (
                <form className="form-stack" onSubmit={submit}>
                  <label>
                    {t('email')}
                    <input
                      required
                      type="email"
                      name="email"
                      dir="ltr"
                      autoComplete="username"
                      maxLength={254}
                      value={email}
                      disabled={busy}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </label>
                  <label>
                    {t('password')}
                    <input
                      required
                      type="password"
                      name="password"
                      autoComplete="current-password"
                      value={password}
                      disabled={busy}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </label>
                  <button className="button primary" type="submit" disabled={busy} aria-busy={busy}>
                    {t(busy ? 'loading' : 'accountSignIn')}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
