export default function Card({ children, className = "", as: Component = "div", ...props }) {
  return (
    <Component className={`surface-card ${className}`} {...props}>
      {children}
    </Component>
  );
}
