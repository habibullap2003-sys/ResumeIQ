export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      className={`button button-${variant} button-${size} ${className}`}
      type={type}
      {...props}
    >
      {children}
    </button>
  )
}
