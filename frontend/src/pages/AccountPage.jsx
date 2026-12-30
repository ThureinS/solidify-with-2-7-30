import { useState } from 'react';
import { changePassword, exportData } from '../api';
import { formatDateWithYear, localDateOf, todayLocal } from '../dates';
import { PASSWORD_RULE, isGoodPassword } from '../password';
import { problemText } from '../problemText';
import Button from '../ui/Button';
import Checkbox from '../ui/Checkbox';
import Field from '../ui/Field';
import Problem from '../ui/Problem';
import ReadingPage from '../ui/ReadingPage';
import Sheet from '../ui/Sheet';
import useForm from '../ui/useForm';

function ChangePassword({ token, email, onNewTokens }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [isChanged, setIsChanged] = useState(false);

  function findError() {
    if (!current) return { field: 'current', message: 'Enter your current password.' };
    if (!isGoodPassword(next)) return { field: 'next', message: PASSWORD_RULE };
    if (next !== again) return { field: 'again', message: 'The two new passwords are not the same.' };
    return null;
  }

  async function send() {
    let newTokens;
    try {
      newTokens = await changePassword(token, current, next);
    } catch (err) {
      if (err.code === 'INVALID_CREDENTIALS') err.field = 'current';
      throw err;
    }
    // The old tokens stopped working, on this device too.
    onNewTokens(newTokens.accessToken, newTokens.refreshToken);
    setCurrent('');
    setNext('');
    setAgain('');
    setIsChanged(true);
  }

  const form = useForm({ findError, onSend: send });
  const showsMessage = isChanged && !form.isBusy && !form.hasError;

  return (
    <Sheet as="form" title="Password" className="form account-part" {...form.formProps}>
      {/* So a password manager knows which account this password is for. */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <Field
        name="current"
        label="Current password"
        type="password"
        autoComplete="current-password"
        value={current}
        onText={setCurrent}
        error={form.errorOf('current')}
      />
      <Field
        name="next"
        label="New password"
        type="password"
        autoComplete="new-password"
        value={next}
        onText={setNext}
        error={form.errorOf('next')}
      />
      <Field
        name="again"
        label="New password again"
        type="password"
        autoComplete="new-password"
        value={again}
        onText={setAgain}
        error={form.errorOf('again')}
      />
      <Problem text={form.problem} />
      <p role="status">{showsMessage && 'Password changed. Your other devices are signed out.'}</p>
      <Button type="submit" kind="main" isBusy={form.isBusy}>
        {form.isBusy ? 'Saving…' : 'Change password'}
      </Button>
    </Sheet>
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
    <Sheet title="Your notes as a file" className="form account-part">
      <p>All notes with their answers, as JSON.</p>
      <Checkbox label="With deleted notes" isChecked={withDeleted} onCheck={setWithDeleted} />
      <Problem text={error} />
      <Button isBusy={isBusy} onClick={download}>
        {isBusy ? 'Preparing…' : 'Download'}
      </Button>
    </Sheet>
  );
}

export default function AccountPage({ token, user, onNewTokens, onSignOut }) {
  const lead = (
    <>
      <b>{user.email}</b>, since {formatDateWithYear(localDateOf(user.createdAt))}
    </>
  );
  return (
    <ReadingPage title="Account" lead={lead}>
      <div className="actions">
        <Button kind="main" to="/account/statistics">
          Statistics
        </Button>
        {user.role === 'ADMIN' && <Button to="/account/users">Users</Button>}
        <Button onClick={onSignOut}>Sign out</Button>
      </div>
      <div className="account-parts">
        <ChangePassword token={token} email={user.email} onNewTokens={onNewTokens} />
        <Download token={token} />
      </div>
    </ReadingPage>
  );
}
