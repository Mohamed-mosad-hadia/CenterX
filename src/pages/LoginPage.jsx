import { language, t } from '../i18n/language.js';
import { useState } from 'react';
import loginIllustration from '../assets/student-login-photo.jpg';
import Button from '../components/common/Button.jsx';
import Icon from '../components/common/Icon.jsx';
import { hasLoginErrors, validateLogin } from '../utils/loginValidation.js';

export default function LoginPage({ onLogin, languageToggle }) {
  const [values, setValues] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name] || errors.form) {
      setErrors((current) => ({ ...current, [name]: '', form: '' }));
    }
    setNotice('');
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    setNotice('');
    if (hasLoginErrors(nextErrors)) return;

    setSubmitting(true);
    try {
      await onLogin(values);
    } catch (error) {
      setErrors({ form: error.message || t("We could not sign you in. Please try again.") });
    } finally {
      setSubmitting(false);
    }
  }

  function unavailable(provider) {
    setNotice(t("{} sign-in is unavailable. Contact your teacher for help.", provider));
    setErrors({});
  }

  return (
    <main className="login-page" dir={language() === "en" ? "ltr" : "rtl"}>
      <section className="login-card" aria-label={t("Student login")}>
        <div className="login-visual" aria-hidden="true">
          <img src={loginIllustration} alt="" />
        </div>

        <div className="login-panel">
          <div className="login-panel__content">
            <div className="login-language">{languageToggle}</div>
            <header className="login-heading">
              <span className="login-heading__eyebrow">{t("Welcome back")}</span>
              <h1>{t("Account Login")}</h1>
              <p>{t("Sign in to the dashboard assigned to your role.")}</p>
            </header>

            <form className="login-form" onSubmit={submit} noValidate>
              {errors.form && <div className="login-alert login-alert--error" role="alert"><Icon name="alert" size={17} />{t(errors.form)}</div>}
              {notice && <div className="login-alert" role="status"><Icon name="alert" size={17} />{notice}</div>}

              <LoginField error={t(errors.identifier)}>
                <label htmlFor="login-identifier">{t("Username")}</label>
                <Icon name="user" size={18} />
                <input
                  id="login-identifier"
                  name="identifier"
                  autoComplete="username"
                  autoFocus
                  value={values.identifier}
                  onChange={(event) => change('identifier', event.target.value)}
                  placeholder={t("Enter your username")}
                  aria-invalid={Boolean(errors.identifier)}
                  aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
                />
                {errors.identifier && <small id="login-identifier-error" role="alert">{t(errors.identifier)}</small>}
              </LoginField>

              <LoginField error={t(errors.password)}>
                <label htmlFor="login-password">{t("Password")}</label>
                <Icon name="lock" size={18} />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={values.password}
                  onChange={(event) => change('password', event.target.value)}
                  onKeyUp={(event) => setCapsLock(event.getModifierState('CapsLock'))}
                  onBlur={() => setCapsLock(false)}
                  placeholder={t("Enter your password")}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : capsLock ? 'login-caps-lock' : undefined}
                />
                <button className="password-toggle" type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? t("Hide password") : t("Show password")}>
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
                </button>
                {errors.password && <small id="login-password-error" role="alert">{t(errors.password)}</small>}
                {!errors.password && capsLock && <small id="login-caps-lock" className="caps-lock">{t("Caps Lock is on.")}</small>}
              </LoginField>

              <button className="login-help" type="button" onClick={() => unavailable('Password recovery')}>{t("Having trouble signing in?")}</button>

              <Button className="login-submit" variant="primary" type="submit" disabled={submitting}>
                {submitting ? <><span className="login-spinner" />{t("Signing in…")}</> : t("Login In")}
              </Button>
            </form>

            <div className="login-divider"><span>{t("Or sign in with")}</span></div>
            <div className="social-login">
              <button type="button" onClick={() => unavailable('Google')}><span className="google-mark">G</span>Google</button>
              <button type="button" onClick={() => unavailable('Facebook')}><span className="facebook-mark">f</span>Facebook</button>
            </div>

            <p className="signup-copy">{t("Don't have an account?")}<button type="button" onClick={() => unavailable('Account registration')}>{t("Signup Now")}</button></p>
          </div>
        </div>
      </section>
    </main>
  );
}

function LoginField({ error, children }) {
  return <div className={`login-field ${error ? 'login-field--error' : ''}`}>{children}</div>;
}
