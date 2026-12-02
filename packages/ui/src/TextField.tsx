import { useId, type InputHTMLAttributes } from "react";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: string;
  hint?: string;
  error?: string;
}

/** Label, hint, and error are wired with htmlFor/aria-describedby/aria-invalid, so callers cannot forget them. */
export function TextField({ label, hint, error, className = "", ...rest }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const described = [hint ? hintId : "", error ? errId : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="sd-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className={`sd-input ${className}`.trim()} aria-describedby={described} aria-invalid={error ? true : undefined} {...rest} />
      {hint && <span id={hintId} className="sd-hint">{hint}</span>}
      {error && <span id={errId} className="sd-error" role="alert">{error}</span>}
    </div>
  );
}
