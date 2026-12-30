import { Link } from 'react-router-dom';

// Everything that looks like a button. kind is 'main' (dark, one per group),
// 'quiet' (soft green) or nothing (a frame). With "to" it is a link to one of
// our pages, with "href" a link to another site.
export default function Button({ kind = '', to, href, isBusy, className = '', ...rest }) {
  const classes = ['button', kind, className].filter(Boolean).join(' ');
  if (to) return <Link to={to} className={classes} {...rest} />;
  if (href) return <a href={href} className={classes} {...rest} />;
  // aria-disabled, not disabled: the button keeps the focus while it waits.
  return <button type="button" className={classes} aria-disabled={isBusy} {...rest} />;
}
