import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { login, register } from '../api';
import ReadingPage from '../components/ReadingPage';

const TEXTS = {
  create: { title: 'Create an account', button: 'Create account', busy: 'Creating your account…' },
  signIn: { title: 'Sign in', button: 'Sign in', busy: 'Signing in…' },
};

// The same password rule as the server (src/dto/auth.schemas.js). The server
// still checks it; here the answer comes without a request.
function findError(isNew, email, password) {
  if (!/.+@.+\..+/.test(email)) {
    return { field: 'email', message: 'Enter an email address, for example name@example.com.' };
  }
  if (isNew && (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password))) {
    return { field: 'password', message: 'Use at least 8 characters, with a letter and a number.' };
  }
  if (!password) return { field: 'password', message: 'Enter your password.' };
  return null;
}

// The API writes its messages in lower case.
function sentence(message) {
  return message.charAt(0).toUpperCase() + message.slice(1);
}

// One form for "Create an account" and "Sign in". kind is 'create' or 'signIn'.
export default function AccountFormPage({ kind, onLoggedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isNew = kind === 'create';
  const texts = TEXTS[kind];

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;
    const fields = event.target.elements;
    const found = findError(isNew, email.trim(), password);
    setError(found);
    if (found) {
      fields[found.field].focus();
      return;
    }
    setIsBusy(true);
    try {
      if (isNew) await register(email.trim(), password);
      const { accessToken, refreshToken } = await login(email.trim(), password);
      // A link to someone's own page (a note, the history) stays where it is.
      if (pathname === '/create-account' || pathname === '/sign-in') navigate('/', { replace: true });
      onLoggedIn(accessToken, refreshToken);
    } catch (err) {
      // An error without a status did not come from the API: no connection.
      const message = err.status ? sentence(err.message) : 'The server did not answer. Try again in a moment.';
      setError({ field: null, message });
      setIsBusy(false);
    }
  }

  function errorProps(field, otherDescription) {
    const isWrong = error?.field === field;
    return {
      'aria-invalid': isWrong || undefined,
      'aria-describedby': [otherDescription, isWrong && 'account-error'].filter(Boolean).join(' ') || undefined,
    };
  }

  return (
    <ReadingPage title={texts.title} className="account-page">
      <h1>{texts.title}</h1>
      <p className="lead">
        {isNew ? 'An account keeps your own notes and their dates. It starts empty.' : 'Your notes and their dates are waiting.'}
      </p>
      <form className="sheet" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            {...errorProps('email')}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isNew ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            {...errorProps('password', isNew && 'password-rule')}
          />
          {isNew && (
            <p id="password-rule" className="note">
              At least 8 characters, with a letter and a number.
            </p>
          )}
        </div>
        {error && (
          <p id="account-error" className="error" role="alert">
            {error.message}
          </p>
        )}
        <button type="submit" className="button main" aria-disabled={isBusy}>
          {isBusy ? texts.busy : texts.button}
        </button>
      </form>
      <p>
        {isNew ? 'You have an account? ' : 'No account yet? '}
        <Link to={isNew ? '/sign-in' : '/create-account'}>{isNew ? 'Sign in' : 'Create one'}</Link>
      </p>
      <p>
        Only looking? <Link to="/">Keep using the demo</Link>
      </p>
    </ReadingPage>
  );
}
