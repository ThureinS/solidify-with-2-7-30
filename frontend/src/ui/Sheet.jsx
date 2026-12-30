// A white area for everything that is not a card. as is the HTML element, for
// example "form". Without a title it needs an aria-label.
export default function Sheet({ as: Element = 'section', title, className = '', children, ...rest }) {
  return (
    <Element className={`sheet ${className}`} {...rest}>
      {title && <h2>{title}</h2>}
      {children}
    </Element>
  );
}
