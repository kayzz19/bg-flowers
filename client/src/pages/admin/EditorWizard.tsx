import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import styles from './AdminPage.module.css';

export type DraftResult<T> = { value: T } | { error: string; step: number };

type EditorStep = {
  title: string;
  content: ReactNode;
  validate?: (data: FormData) => string | undefined;
};

export function EditorWizard<T>({
  title,
  steps,
  busy,
  uploading = false,
  saveLabel,
  onDirty,
  onCancel,
  onSave,
  createDraft,
  preview,
}: {
  title: string;
  steps: EditorStep[];
  busy: boolean;
  uploading?: boolean;
  saveLabel: string;
  onDirty?: () => void;
  onCancel: () => void;
  onSave: (value: T) => void;
  createDraft: (data: FormData) => DraftResult<T>;
  preview: (value: T) => ReactNode;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<T>();
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const activeFields = useRef<HTMLDivElement>(null);
  const reviewing = step === steps.length;
  const locked = busy || uploading;
  const labels = [...steps.map((item) => item.title), 'Предпросмотр'];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'nearest' });
  }, [step]);

  function goTo(index: number) {
    setError('');
    setStep(index);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;
    if (reviewing) {
      if (draft !== undefined) onSave(draft);
      return;
    }

    const fields = activeFields.current?.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >('input, select, textarea');
    for (const field of fields ?? []) {
      if (!field.willValidate) continue;
      if (!field.reportValidity()) return;
      if (field.required && !field.value.trim()) {
        setError('Заполните обязательные поля.');
        field.focus();
        return;
      }
    }

    const data = new FormData(event.currentTarget);
    const stepError = steps[step]?.validate?.(data);
    if (stepError) {
      setError(stepError);
      return;
    }

    if (step + 1 === steps.length) {
      const result = createDraft(data);
      if ('error' in result) {
        setStep(result.step);
        setError(result.error);
        return;
      }
      setDraft(result.value);
    }
    goTo(step + 1);
  }

  return (
    <form
      className={`${styles.productForm} ${styles.editorWizard}`}
      noValidate
      onSubmit={submit}
      onInput={() => {
        if (error) setError('');
        onDirty?.();
      }}
    >
      <div className={styles.wizardHeader}>
        <h2>{title}</h2>
        <p>
          Шаг {step + 1} из {labels.length}
        </p>
        <ol className={styles.wizardProgress} aria-label="Шаги редактирования">
          {labels.map((label, index) => (
            <li key={label} aria-current={index === step ? 'step' : undefined}>
              {index < step ? (
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => goTo(index)}
                >
                  {label}
                </button>
              ) : (
                <span>{label}</span>
              )}
            </li>
          ))}
        </ol>
      </div>
      <h3 ref={heading} tabIndex={-1} className={styles.wizardStepTitle}>
        {labels[step]}
      </h3>
      {steps.map((item, index) => (
        <div
          key={item.title}
          hidden={index !== step}
          ref={index === step ? activeFields : undefined}
        >
          {item.content}
        </div>
      ))}
      {reviewing && draft !== undefined && (
        <div className={styles.wizardPreview}>{preview(draft)}</div>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.wizardActions}>
        <button
          type="button"
          className="button button--outline"
          disabled={locked}
          onClick={onCancel}
        >
          Отмена
        </button>
        <div className={styles.actions}>
          {step > 0 && (
            <button
              type="button"
              className="button button--outline"
              disabled={locked}
              onClick={() => goTo(step - 1)}
            >
              Назад
            </button>
          )}
          <button type="submit" className="button" disabled={locked}>
            {busy ? 'Сохраняем…' : reviewing ? saveLabel : 'Далее'}
          </button>
        </div>
      </div>
    </form>
  );
}
