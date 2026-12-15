import { useId } from 'react';

// className отива на обвивката, всичко останало на самото поле
function Input({ label, error, className = '', ...props }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-12.25 w-full rounded-xl border bg-panel px-4 py-3.5 text-[13px] placeholder:text-sub ${error ? 'border-danger' : 'border-line'}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-danger">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </div>
  );
}

export default Input;
