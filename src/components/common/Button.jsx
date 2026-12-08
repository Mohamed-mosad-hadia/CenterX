export default function Button({ variant = 'secondary', size = 'md', className = '', type = 'button', children, ...props }) {
  return <button type={type} className={`button button--${variant} button--${size} ${className}`} {...props}>{children}</button>;
}
