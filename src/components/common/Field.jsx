export default function Field({ label, id, error, hint, className = '', ...props }) {
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <input aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} id={id} {...props} />
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </div>
  )
}
