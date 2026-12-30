import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { login, register } from '../api';
import { PASSWORD_RULE, isGoodPassword } from '../password';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Problem from '../ui/Problem';
import ReadingPage from '../ui/ReadingPage';
import Sheet from '../ui/Sheet';
import useForm from '../ui/useForm';

const TEXTS = {
  create: {
    title: 'Create an account',
    lead: 'Your own notes, on every device. It starts empty.',
    button: 'Create account',
    busy: 'Creating your account…',
  },
  signIn: { title: 'Sign in', lead: 'Your notes are waiting.', button: 'Sign in', busy: 'Signing in…' },
};

// One form for "Create an account" and "Sign in". kind is 'create' or 'signIn'.
// lead: another first line than the usual one.
export default function AccountFormPage({ kind, lead, onLoggedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const createdEmail = useRef(null); // the account exists, only signing in failed
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isNew = kind === 'create';
  const texts = TEXTS[kind];

  function findError() {
    if (!/.+@.+\..+/.test(email.trim())) {
      return { field: 'email', message: 'Enter an email address, for example name@example.com.' };
    }
    if (isNew && !isGoodPassword(password)) return { field: 'password', message: PASSWORD_RULE };
    if (!password) return { field: 'password', message: 'Enter your password.' };
    return null;
  }

  async function send() {
    if (isNew && createdEmail.current !== email.trim()) {
      try {
        await register(email.trim(), password);
      } catch (err) {
        if (err.status === 409) err.message = 'This email already has an account. Sign in instead.';
        throw err;
      }
      createdEmail.current = email.trim();
    }
    const { accessToken, refreshToken } = await login(email.trim(), password);
    // A link to someone's own page (a note, the history) stays where it is.
    if (pathname === '/create-account' || pathname === '/sign-in') navigate('/', { replace: true });
    onLoggedIn(accessToken, refreshToken);
  }

  const form = useForm({ findError, onSend: send });

  return (
    <ReadingPage title={texts.title} lead={lead || texts.lead} className="account-page">
      <Sheet as="form" className="form" {...form.formProps}>
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onText={setEmail}
          error={form.errorOf('email')}
        />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete={isNew ? 'new-password' : 'current-password'}
          hint={isNew && '8 or more characters, a letter, a number'}
          value={password}
          onText={setPassword}
          error={form.errorOf('password')}
        />
        <Problem text={form.problem} />
        <Button type="submit" kind="main" isBusy={form.isBusy}>
          {form.isBusy ? texts.busy : texts.button}
        </Button>
      </Sheet>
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
