import Spinner from './Spinner.jsx';

const variants = {
  primary: 'bg-primary text-white shadow-[0_3px_7px_#7560df1c] enabled:hover:brightness-96',
  secondary:
    'border border-line bg-panel text-ink enabled:hover:bg-soft enabled:hover:text-primary',
};

function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`inline-flex min-h-10.5 cursor-pointer items-center justify-center gap-2 rounded-[10px] px-4.25 py-2.75 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export default Button;
