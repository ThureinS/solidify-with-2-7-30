import Button from './Button';

// A few choices side by side; exactly one is picked. label names the group for
// a screen reader. options: [{ value, text }].
export default function ChoiceBar({ label, options, picked, onPick }) {
  return (
    <div className="choice-bar" role="group" aria-label={label}>
      {options.map(({ value, text }) => (
        <Button key={value} aria-pressed={value === picked} onClick={() => onPick(value)}>
          {text}
        </Button>
      ))}
    </div>
  );
}
