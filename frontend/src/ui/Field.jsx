import { useId } from 'react';

// A text field with its label on the frame. While the field is empty the label
// stands inside; it moves up onto the frame when the field has the focus or a
// text. The CSS does that, and it knows "empty" from :placeholder-shown, so
// there is always a placeholder, if need be a space.
//
// example is a sample text, seen only after the label has moved up. Every other
// prop (name, type, value, maxLength, ref …) goes to the input itself.
export default function Field({ label, hint, error, example, isLong = false, onText, className = '', ...rest }) {
  const id = useId();
  const Input = isLong ? 'textarea' : 'input';
  const descriptions = [rest['aria-describedby'], hint && `${id}-hint`, error && `${id}-error`];
  return (
    <div className={`field ${className}`}>
      <div className="field-box">
        <Input
          {...rest}
          id={id}
          placeholder={example || ' '}
          onChange={(event) => onText(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptions.filter(Boolean).join(' ') || undefined}
        />
        <label htmlFor={id}>{label}</label>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="note">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
