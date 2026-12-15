// Без текст не показва нищо
function ErrorMessage({ className = '', children }) {
  if (!children) return null;

  return (
    <div
      role="alert"
      className={`flex gap-2 rounded-xl border border-danger-line bg-danger-bg px-3.5 py-3 text-[13px] font-medium text-danger ${className}`}
    >
      <span aria-hidden="true">⚠</span>
      <span>{children}</span>
    </div>
  );
}

export default ErrorMessage;
