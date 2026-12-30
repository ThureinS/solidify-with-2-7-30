// What went wrong, in red. Only on white: see the colours in docs/design-system.md.
export default function Problem({ text }) {
  return (
    text && (
      <p className="error" role="alert">
        {text}
      </p>
    )
  );
}
