import ReadingPage from '../components/ReadingPage';

export default function AccountPage({ user, onSignOut }) {
  return (
    <ReadingPage title="Account">
      <h1>Account</h1>
      <p className="lead">{user.email}</p>
      <div className="actions">
        <button type="button" className="button" onClick={onSignOut}>
          Sign out
        </button>
      </div>
    </ReadingPage>
  );
}
