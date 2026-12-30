import { Link, NavLink } from 'react-router-dom';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import '../styles/index.css';

const TABS = [
  { to: '/', label: 'Today', icon: 'today' },
  { to: '/notes', label: 'All notes', icon: 'list' },
  { to: '/calendar', label: 'Calendar', icon: 'calendar' },
  {
    to: '/how-it-works',
    label: 'How it works',
    shortLabel: 'Guide', // a phone has no room for the long one
    icon: 'help',
  },
];

// The frame around every page: logo, tabs, account. On a phone the CSS
// moves the tabs to the bottom of the screen, near the thumb.
export default function SolidifyShell({ waitingCount, isDemo, children }) {
  return (
    <div className="solidify">
      <header className="top-bar">
        <Link to="/" className="logo">
          <svg viewBox="0 0 30 30" aria-hidden="true">
            <rect x="8" y="3" width="17" height="21" rx="4" transform="rotate(12 16 14)" />
            <rect x="4.5" y="5" width="17" height="21" rx="4" />
          </svg>
          Solidify
        </Link>
        <nav className="tabs" aria-label="Main">
          {TABS.map(({ to, label, shortLabel, icon }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icon name={icon} />
              {shortLabel ? (
                <>
                  <span className="wide-only">{label}</span>
                  <span className="phone-only">{shortLabel}</span>
                </>
              ) : (
                label
              )}
              {to === '/' && waitingCount > 0 && (
                <b className="count">
                  {waitingCount}
                  <span className="visually-hidden"> left</span>
                </b>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="top-account">
          {isDemo ? (
            <>
              <Link to="/sign-in" className="top-sign-in">
                Sign in
              </Link>
              <Button to="/create-account" className="join">
                <span className="long-name">Create account</span>
                <span className="short-name">Sign up</span>
              </Button>
            </>
          ) : (
            <Button to="/account" className="join">
              Account
            </Button>
          )}
        </div>
      </header>
      {children}
    </div>
  );
}
