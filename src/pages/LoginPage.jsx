import { useState } from 'react';
import loginIllustration from '../assets/student-login-photo.jpg';
import Button from '../components/common/Button.jsx';
import Icon from '../components/common/Icon.jsx';
import { hasLoginErrors, validateLogin } from '../utils/loginValidation.js';

export default function LoginPage({ onLogin }) {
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
      setErrors({ form: error.message || 'We could not sign you in. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  }

  function unavailable(provider) {
    setNotice(`${provider} sign-in is unavailable. Contact your teacher for help.`);
    setErrors({});
  }

  return (
    <main className="login-page" dir="ltr">
      <section className="login-card" aria-label="Student login">
        <div className="login-visual" aria-hidden="true">
          <img src={loginIllustration} alt="" />
        </div>

        <div className="login-panel">
          <div className="login-panel__content">
            <header className="login-heading">
              <span className="login-heading__eyebrow">Welcome back</span>
              <h1>Account Login</h1>
              <p>Sign in to the dashboard assigned to your role.</p>
            </header>

            <form className="login-form" onSubmit={submit} noValidate>
              {errors.form && <div className="login-alert login-alert--error" role="alert"><Icon name="alert" size={17} />{errors.form}</div>}
              {notice && <div className="login-alert" role="status"><Icon name="alert" size={17} />{notice}</div>}

              <LoginField error={errors.identifier}>
                <label htmlFor="login-identifier">Username</label>
                <Icon name="user" size={18} />
                <input
                  id="login-identifier"
                  name="identifier"
                  autoComplete="username"
                  autoFocus
                  value={values.identifier}
                  onChange={(event) => change('identifier', event.target.value)}
                  placeholder="Enter your username"
                  aria-invalid={Boolean(errors.identifier)}
                  aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
                />
                {errors.identifier && <small id="login-identifier-error" role="alert">{errors.identifier}</small>}
              </LoginField>

              <LoginField error={errors.password}>
                <label htmlFor="login-password">Password</label>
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
                  placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : capsLock ? 'login-caps-lock' : undefined}
                />
                <button className="password-toggle" type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
                </button>
                {errors.password && <small id="login-password-error" role="alert">{errors.password}</small>}
                {!errors.password && capsLock && <small id="login-caps-lock" className="caps-lock">Caps Lock is on.</small>}
              </LoginField>

              <button className="login-help" type="button" onClick={() => unavailable('Password recovery')}>Having trouble signing in?</button>

              <Button className="login-submit" variant="primary" type="submit" disabled={submitting}>
                {submitting ? <><span className="login-spinner" />Signing in…</> : 'Login In'}
              </Button>
            </form>

            <div className="login-divider"><span>Or sign in with</span></div>
            <div className="social-login">
              <button type="button" onClick={() => unavailable('Google')}><span className="google-mark">G</span>Google</button>
              <button type="button" onClick={() => unavailable('Facebook')}><span className="facebook-mark">f</span>Facebook</button>
            </div>

            <p className="signup-copy">Don&apos;t have an account? <button type="button" onClick={() => unavailable('Account registration')}>Signup Now</button></p>
          </div>
        </div>
      </section>
    </main>
  );
}

function LoginField({ error, children }) {
  return <div className={`login-field ${error ? 'login-field--error' : ''}`}>{children}</div>;
}
