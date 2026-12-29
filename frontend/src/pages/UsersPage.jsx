import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { listUsers, suspendUser, unsuspendUser } from '../api';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadProblem from '../components/LoadProblem';
import ReadingPage from '../components/ReadingPage';
import Toast from '../components/Toast';
import useLoaded from '../components/useLoaded';
import { formatDate, plural } from '../dates';
import { problemText } from '../problemText';

function describe(user, isMe) {
  const joined = user.createdAt.slice(0, 10);
  const parts = [`Since ${formatDate(joined)} ${joined.slice(0, 4)}`];
  if (user.role === 'ADMIN') parts.push('admin');
  if (user.isDemo) parts.push('demo account');
  if (isMe) parts.push('you');
  return parts.join(', ');
}

// Only for an admin. The server refuses to suspend yourself or the demo
// account, so those two have no button.
export default function UsersPage({ token, me }) {
  const load = useCallback(() => listUsers(token), [token]);
  const { data, setData, error, tryAgain } = useLoaded(load);
  const [asked, setAsked] = useState(null); // the user in the dialog
  const [message, setMessage] = useState('');
  const list = useRef(null);
  const focusUser = useRef(null); // whose button gets the focus after the next render

  useEffect(() => {
    if (!focusUser.current) return;
    list.current?.querySelector(`[data-user="${focusUser.current}"]`)?.focus();
    focusUser.current = null;
  }, [data, asked]);

  async function change(user, isSuspended) {
    setAsked(null);
    setMessage('');
    focusUser.current = user.id;
    try {
      await (isSuspended ? suspendUser(token, user.id) : unsuspendUser(token, user.id));
      focusUser.current = user.id;
      setData((old) => ({
        ...old,
        users: old.users.map((other) => (other.id === user.id ? { ...other, isSuspended } : other)),
      }));
      setMessage(isSuspended ? `${user.email} is suspended.` : `${user.email} can sign in again.`);
    } catch (err) {
      setMessage(problemText(err));
    }
  }

  async function showMore() {
    setMessage('');
    try {
      const next = await listUsers(token, { page: data.page + 1 });
      focusUser.current = next.users[0]?.id;
      setData((old) => ({ ...next, users: [...old.users, ...next.users] }));
    } catch (err) {
      setMessage(problemText(err));
    }
  }

  return (
    <ReadingPage title="Users">
      <h1>Users</h1>
      {error && <LoadProblem error={error} onTryAgain={tryAgain} />}
      {!data && !error && <p role="status">Loading…</p>}
      {data && (
        <>
          <p className="lead">{plural(data.total, 'account')}</p>
          <ul className="users" ref={list}>
            {data.users.map((user) => (
              <li key={user.id} className={user.isSuspended ? 'user-suspended' : ''}>
                <span>
                  <b>{user.email}</b>
                  <small>
                    {user.isSuspended && 'Suspended. '}
                    {describe(user, user.id === me.id)}
                  </small>
                </span>
                {user.isSuspended && (
                  <button
                    type="button"
                    className="button"
                    data-user={user.id}
                    aria-label={`Allow again: ${user.email}`}
                    onClick={() => change(user, false)}
                  >
                    Allow again
                  </button>
                )}
                {!user.isSuspended && !user.isDemo && user.id !== me.id && (
                  <button
                    type="button"
                    className="button"
                    data-user={user.id}
                    aria-label={`Suspend ${user.email}`}
                    onClick={() => setAsked(user)}
                  >
                    Suspend
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="actions">
        {data && data.users.length < data.total && (
          <button type="button" className="button main" onClick={showMore}>
            Show more users
          </button>
        )}
        <Link to="/account" className="button">
          Back to Account
        </Link>
      </div>
      <Toast message={message} button="Close" onPress={() => setMessage('')} />
      {asked && (
        <ConfirmDialog
          title="Suspend this account?"
          text={`${asked.email} is signed out everywhere and cannot sign in until you allow it again.`}
          button="Suspend"
          onConfirm={() => change(asked, true)}
          onClose={() => {
            focusUser.current = asked.id;
            setAsked(null);
          }}
        />
      )}
    </ReadingPage>
  );
}
