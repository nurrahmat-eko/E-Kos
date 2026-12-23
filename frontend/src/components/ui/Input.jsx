import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input(
  {
    id,
    label,
    hideLabel = false,
    error,
    hint,
    compact = false,
    className = '',
    ...rest
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const hintId = !error && hint ? `${inputId}-hint` : undefined;
  const describedBy = errorId || hintId;

  const inputClasses = [
    'rk-input',
    compact ? 'rk-input--compact' : '',
    error ? 'rk-input--invalid' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="rk-field">
      {label && (
        <label
          htmlFor={inputId}
          className={hideLabel ? 'rk-sr-only' : 'rk-field-label'}
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={inputClasses}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
      />
      {error && (
        <span id={errorId} className="rk-field-error" role="alert">
          {error}
        </span>
      )}
      {!error && hint && (
        <span id={hintId} className="rk-field-hint">
          {hint}
        </span>
      )}
    </div>
  );
});
