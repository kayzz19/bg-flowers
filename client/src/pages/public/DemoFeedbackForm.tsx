import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import styles from './InformationPage.module.css';

const ratings = [1, 2, 3, 4, 5];
const photoTypes = ['image/jpeg', 'image/png'];
const maxPhotoSize = 10 * 1024 * 1024;

export function DemoFeedbackForm({ kind }: { kind: 'review' | 'question' }) {
  const id = useId();
  const photoInput = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [checked, setChecked] = useState(false);
  const isReview = kind === 'review';

  function validatePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    let error = '';

    if (file) {
      if (!file.size || !photoTypes.includes(file.type)) {
        error = 'Выберите изображение в формате JPG или PNG.';
      } else if (file.size > maxPhotoSize) {
        error = 'Размер фотографии должен быть не больше 10 МБ.';
      }
    }

    input.setCustomValidity(error);
    setHasPhoto(Boolean(file));
    setPhotoError(error);
  }

  function removePhoto() {
    const input = photoInput.current;
    if (!input) return;

    input.value = '';
    input.setCustomValidity('');
    setHasPhoto(false);
    setPhotoError('');
    setChecked(false);
    input.focus();
  }

  function checkForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = event.currentTarget.elements.namedItem('message');

    if (message instanceof HTMLTextAreaElement && !message.value.trim()) {
      message.setCustomValidity(
        isReview ? 'Напишите текст отзыва.' : 'Напишите ваш вопрос.',
      );
      message.reportValidity();
      return;
    }

    setChecked(true);
  }

  return (
    <form
      className={styles.feedbackForm}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-demo`}
      onInput={() => setChecked(false)}
      onSubmit={checkForm}
    >
      <h2 id={`${id}-title`}>
        {isReview ? 'Оставить отзыв' : 'Задать вопрос'}
      </h2>
      <p className={styles.demoNote} id={`${id}-demo`}>
        Демонстрационная форма. Введённые данные проверяются в браузере,
        отправка отключена.
      </p>
      <label className={styles.field}>
        Ваше имя
        <input
          name="name"
          autoComplete="name"
          pattern={String.raw`.*\S.*`}
          title="Укажите имя"
          maxLength={100}
          required
        />
      </label>
      {isReview ? (
        <fieldset className={styles.rating}>
          <legend>Оценка</legend>
          <div className={styles.ratingOptions}>
            {ratings.map((rating) => (
              <label key={rating}>
                <input
                  type="radio"
                  name="rating"
                  value={rating}
                  aria-label={`${rating} из 5`}
                  required
                />
                <span aria-hidden="true">{rating}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <label className={styles.field}>
          Электронная почта
          <input type="email" name="email" autoComplete="email" required />
        </label>
      )}
      <label className={styles.field}>
        {isReview ? 'Текст отзыва' : 'Ваш вопрос'}
        <textarea
          name="message"
          rows={5}
          maxLength={2000}
          required
          onInput={(event) => event.currentTarget.setCustomValidity('')}
        />
      </label>
      {isReview && (
        <div className={styles.field}>
          <label htmlFor={`${id}-photo`}>Фото (необязательно)</label>
          <input
            id={`${id}-photo`}
            ref={photoInput}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            aria-describedby={`${id}-photo-help ${id}-photo-error`}
            aria-invalid={Boolean(photoError)}
            onChange={validatePhoto}
          />
          <small id={`${id}-photo-help`}>JPG или PNG, до 10 МБ.</small>
          <p className={styles.formError} id={`${id}-photo-error`} role="alert">
            {photoError}
          </p>
          {hasPhoto && (
            <button
              className={`button button--outline ${styles.removePhoto}`}
              type="button"
              onClick={removePhoto}
            >
              Удалить фото
            </button>
          )}
        </div>
      )}
      <label className={styles.consent}>
        <input type="checkbox" name="consent" required />
        Согласен на проверку введённых данных в браузере.
      </label>
      <button className="button" type="submit">
        {isReview ? 'Проверить отзыв' : 'Проверить вопрос'}
      </button>
      <p className={styles.formResult} role="status">
        {checked && 'Демонстрационная проверка пройдена. Отправка отключена.'}
      </p>
    </form>
  );
}
