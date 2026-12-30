import { ICONS } from './icons';

// Drawn in the colour of the text. The word beside it says what it means, so a
// screen reader skips the icon. name is a key of ICONS.
export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
