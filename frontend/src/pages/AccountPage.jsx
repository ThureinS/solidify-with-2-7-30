import { useState } from 'react';
import { Link } from 'react-router-dom';
import { changePassword, exportData } from '../api';
import ReadingPage from '../components/ReadingPage';
import { formatDate, todayLocal } from '../dates';
import { PASSWORD_RULE, isGoodPassword } from '../password';
import { problemText } from '../problemText';

function PasswordField({ id, label, autoComplete, value, onChange, error }) {
  const isWrong = error?.field === id;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type="password"
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={isWrong || undefined}
        aria-describedby={isWrong ? 'password-error' : undefined}
      />
    </div>
  );
}

function ChangePassword({ token, email, onNewTokens }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  function findError() {
    if (!current) return { field: 'current', message: 'Enter your current password.' };
    if (!isGoodPassword(next)) return { field: 'next', message: PASSWORD_RULE };
    if (next !== again) return { field: 'again', message: 'The two new passwords are not the same.' };
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;
    const fields = event.target.elements;
    const found = findError();
    setError(found);
    setMessage('');
    if (found) {
      fields[found.field].focus();
      return;
    }
    setIsBusy(true);
    try {
      const { accessToken, refreshToken } = await changePassword(token, current, next);
      // The old tokens stopped working, on this device too.
      onNewTokens(accessToken, refreshToken);
      setCurrent('');
      setNext('');
      setAgain('');
      setMessage('Password changed. Your other devices are signed out.');
    } catch (err) {
      setError({ field: null, message: problemText(err) });
    }
    setIsBusy(false);
  }

  return (
    <form className="sheet account-part" onSubmit={handleSubmit} noValidate>
      <h2>Password</h2>
      {/* So a password manager knows which account this password is for. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        id="current"
        label="Current password"
        autoComplete="current-password"
        value={current}
        onChange={setCurrent}
        error={error}
      />
      <PasswordField
        id="next"
        label="New password"
        autoComplete="new-password"
        value={next}
        onChange={setNext}
        error={error}
      />
      <PasswordField
        id="again"
        label="New password again"
        autoComplete="new-password"
        value={again}
        onChange={setAgain}
        error={error}
      />
      {error && (
        <p id="password-error" className="error" role="alert">
          {error.message}
        </p>
      )}
      <p role="status">{message}</p>
      <button type="submit" className="button main" aria-disabled={isBusy}>
        {isBusy ? 'Saving…' : 'Change password'}
      </button>
    </form>
  );
}

function saveAsFile(data, fileName) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function Download({ token }) {
  const [withDeleted, setWithDeleted] = useState(false);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function download() {
    if (isBusy) return;
    setIsBusy(true);
    setError('');
    try {
      saveAsFile(await exportData(token, withDeleted), `solidify-notes-${todayLocal()}.json`);
    } catch (err) {
      setError(problemText(err));
    }
    setIsBusy(false);
  }

  return (
    <section className="sheet account-part">
      <h2>Your notes as a file</h2>
      <p>All notes with their answers, as JSON.</p>
      <label className="check">
        <input type="checkbox" checked={withDeleted} onChange={(event) => setWithDeleted(event.target.checked)} />
        With deleted notes
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="button" aria-disabled={isBusy} onClick={download}>
        {isBusy ? 'Preparing…' : 'Download'}
      </button>
    </section>
  );
}

export default function AccountPage({ token, user, onNewTokens, onSignOut }) {
  const joined = user.createdAt.slice(0, 10);
  return (
    <ReadingPage title="Account">
      <h1>Account</h1>
      <p className="lead account-name">
        <b>{user.email}</b>, since {formatDate(joined)} {joined.slice(0, 4)}
      </p>
      <div className="actions">
        <Link to="/account/statistics" className="button main">
          Statistics
        </Link>
        {user.role === 'ADMIN' && (
          <Link to="/account/users" className="button">
            Users
          </Link>
        )}
        <button type="button" className="button" onClick={onSignOut}>
          Sign out
        </button>
      </div>
      <div className="account-parts">
        <ChangePassword token={token} email={user.email} onNewTokens={onNewTokens} />
        <Download token={token} />
      </div>
    </ReadingPage>
  );
}
