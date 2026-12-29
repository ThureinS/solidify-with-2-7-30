import { useEffect } from 'react';

// The frame of every page except Today. The title is for the browser tab.
export default function ReadingPage({ title, className = '', children }) {
  useEffect(() => {
    document.title = `${title} · Solidify`;
    return () => {
      document.title = 'Solidify';
    };
  }, [title]);

  return (
    <main className={`reading-page ${className}`} tabIndex={-1}>
      {children}
    </main>
  );
}
