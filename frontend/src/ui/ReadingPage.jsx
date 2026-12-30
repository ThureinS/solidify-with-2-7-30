import { useEffect } from 'react';

// The frame of every page except Today: the title of the browser tab, the
// heading and the line below it. A page that draws its own heading, or
// is still loading, says hasHeading={false}.
export default function ReadingPage({ title, lead, hasHeading = true, className = '', children }) {
  useEffect(() => {
    document.title = `${title} · Solidify`;
    return () => {
      document.title = 'Solidify';
    };
  }, [title]);

  return (
    <main className={`reading-page ${className}`} tabIndex={-1}>
      {hasHeading && <h1>{title}</h1>}
      {lead && <p className="lead">{lead}</p>}
      {children}
    </main>
  );
}
