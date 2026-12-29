import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import '../styles/solidify.css';

const COLOURS_KEY = 'solidify-colours';

function readColours() {
  return localStorage.getItem(COLOURS_KEY) === 'red' ? 'red' : 'mint';
}

const TABS = [
  { to: '/', label: 'Today', icon: 'M7 7h13v13H7zM4 16V4h12' },
  { to: '/notes', label: 'All notes', icon: 'M4 6h16M4 12h16M4 18h10' },
  { to: '/calendar', label: 'Calendar', icon: 'M4 6h16v14H4zM4 11h16M9 3v4M15 3v4' },
  {
    to: '/how-it-works',
    label: 'How it works',
    icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.8v.1',
  },
];

// The frame around every page: logo, tabs, colour button. On a phone the CSS
// moves the tabs to the bottom of the screen, near the thumb.
export default function SolidifyShell({ waitingCount, children }) {
  const [colours, setColours] = useState(readColours);
  const { pathname } = useLocation();
  const otherColours = colours === 'mint' ? 'red' : 'mint';

  function switchColours() {
    localStorage.setItem(COLOURS_KEY, otherColours);
    setColours(otherColours);
  }

  return (
    <div className="solidify" data-colours={colours} data-page={pathname === '/' ? 'today' : 'reading'}>
      <header className="top-bar">
        <Link to="/" className="logo">
          <svg viewBox="0 0 30 30" aria-hidden="true">
            <rect x="8" y="3" width="17" height="21" rx="4" transform="rotate(12 16 14)" />
            <rect x="4.5" y="5" width="17" height="21" rx="4" />
          </svg>
          Solidify
        </Link>
        <nav className="tabs" aria-label="Main">
          {TABS.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {label}
              {to === '/' && waitingCount > 0 && (
                <b className="count">
                  {waitingCount}
                  <span className="visually-hidden"> left</span>
                </b>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="top-actions">
          <button
            type="button"
            className="colour-button"
            onClick={switchColours}
            aria-label={`Use the ${otherColours} colours`}
            title={`Use the ${otherColours} colours`}
          >
            <span />
          </button>
          <Link to="/create-account" className="button join">
            Create account
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}
