import { useCallback, useEffect, useRef, useState } from 'react';
import { listUsers, suspendUser, unsuspendUser } from '../api';
import useLoaded from '../components/useLoaded';
import { formatDateWithYear, localDateOf, plural } from '../dates';
import { problemText } from '../problemText';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import Field from '../ui/Field';
import LoadProblem from '../ui/LoadProblem';
import ReadingPage from '../ui/ReadingPage';
import Toast from '../ui/Toast';

const TYPING_PAUSE_MS = 250;

function describe(user, isMe) {
  const parts = [`Since ${formatDateWithYear(localDateOf(user.createdAt))}`];
  if (user.role === 'ADMIN') parts.push('admin');
  if (user.isDemo) parts.push('demo account');
  if (isMe) parts.push('you');
  return parts.join(', ');
}

// Only for an admin. The server refuses to suspend yourself or the demo
// account, so those two have no button.
export default function UsersPage({ token, me }) {
  const [typed, setTyped] = useState(''); // what stands in the search field
  const [search, setSearch] = useState(''); // what the list shows, after a pause in typing
  const load = useCallback(() => listUsers(token, { search }), [token, search]);
  const { data, setData, error, tryAgain } = useLoaded(load);
  const [asked, setAsked] = useState(null); // the user in the dialog
  const [message, setMessage] = useState('');
  const searchField = useRef(null);
  const newestSearch = useRef(search);
  const list = useRef(null);
  const focusUser = useRef(null); // whose button gets the focus after the next render

  useEffect(() => {
    if (!focusUser.current) return;
    list.current?.querySelector(`[data-user="${focusUser.current}"]`)?.focus();
    focusUser.current = null;
  }, [data, asked]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  useEffect(() => {
    newestSearch.current = search;
  }, [search]);

  function clearSearch() {
    setTyped('');
    searchField.current.focus();
  }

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
      const next = await listUsers(token, { page: data.page + 1, search });
      // Another search began while this one was on its way.
      if (newestSearch.current !== search) return;
      focusUser.current = next.users[0]?.id;
      setData((old) => ({ ...next, users: [...old.users, ...next.users] }));
    } catch (err) {
      setMessage(problemText(err));
    }
  }

  return (
    <ReadingPage title="Users" lead={data && plural(data.total, 'account')}>
      <Field
        ref={searchField}
        type="search"
        label="Search by email"
        maxLength={200}
        value={typed}
        onText={setTyped}
      />
      <p className="visually-hidden" role="status">
        {data && search && `${plural(data.total, 'account')} found`}
      </p>
      {error && <LoadProblem error={error} onTryAgain={tryAgain} />}
      {!data && !error && <p role="status">Loading…</p>}
      {data?.total === 0 && (
        <div className="no-match">
          <p>No account matches.</p>
          <Button onClick={clearSearch}>Clear search</Button>
        </div>
      )}
      {data && (
        <>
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
                  <Button
                    data-user={user.id}
                    aria-label={`Allow again: ${user.email}`}
                    onClick={() => change(user, false)}
                  >
                    Allow again
                  </Button>
                )}
                {!user.isSuspended && !user.isDemo && user.id !== me.id && (
                  <Button
                    data-user={user.id}
                    aria-label={`Suspend ${user.email}`}
                    onClick={() => setAsked(user)}
                  >
                    Suspend
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="actions">
        {data && data.users.length < data.total && (
          <Button kind="main" onClick={showMore}>
            Show more users
          </Button>
        )}
        <Button to="/account">Back to Account</Button>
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
