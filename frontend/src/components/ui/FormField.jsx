export default function FormField({
  id,
  label,
  hint,
  error,
  as = "input",
  children,
  className = "",
  ...props
}) {
  const Component = as;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="form-label">
        {label}
        {props.required && <span className="ml-1 text-teal-600" aria-hidden="true">*</span>}
      </label>
      <Component
        id={id}
        className={`form-input ${as === "textarea" ? "min-h-28 resize-y" : ""}`}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {children}
      </Component>
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs leading-5 text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
