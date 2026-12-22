import { useLocalDataRevision } from '../../shared/local/changes';
import { useEffect, useState, type FormEvent } from 'react';
import { adminPromotionsApi } from '../../entities/catalog/adminRecordsApi';
import { adminProductsApi } from '../../entities/catalog/adminProductsApi';
import type {
  Product,
  ProductImage,
  Promotion,
} from '../../entities/catalog/model';
import { promotionStatus } from '../../entities/catalog/promotionStatus';
import { PromotionCard } from '../../features/catalog/PromotionCard';
import { AdminRecords, type RecordEditorProps } from './AdminRecords';
import { ProductPhotos } from './ProductPhotos';
import styles from './AdminPage.module.css';

const statuses = {
  active: 'Активна',
  scheduled: 'Запланирована',
  ended: 'Завершена',
  hidden: 'Скрыта',
};
const moscowInput = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function localValue(date?: string) {
  return date ? moscowInput.format(new Date(date)).replace(' ', 'T') : '';
}

function utc(value: FormDataEntryValue | null) {
  return typeof value === 'string' && value
    ? new Date(`${value}:00+03:00`).toISOString()
    : undefined;
}

export function AdminPromotions({
  onSessionEnd,
}: {
  onSessionEnd: () => void;
}) {
  return (
    <AdminRecords
      api={adminPromotionsApi}
      onSessionEnd={onSessionEnd}
      title={(item) => item.title}
      statusOf={(item) => promotionStatus(item, Date.now())}
      statuses={statuses}
      addLabel="Добавить акцию"
      editor={PromotionEditor}
      preview={(item) => <PromotionCard promotion={item} />}
    />
  );
}

function PromotionEditor({
  record,
  busy,
  onSave,
  onCancel,
  onDirty,
}: RecordEditorProps<Promotion>) {
  const [images, setImages] = useState<ProductImage[]>(
    record?.image ? [record.image] : [],
  );
  const [selected, setSelected] = useState(record?.productIds ?? []);
  const [limited, setLimited] = useState(Boolean(record?.endsAt));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState<Product[]>();
  const [productError, setProductError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');

  const dataRevision = useLocalDataRevision();

  useEffect(() => {
    const controller = new AbortController();
    void adminProductsApi
      .list(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setProducts(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setProductError(true);
      });
    return () => controller.abort();
  }, [retry, dataRevision]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploading || !products) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    const description = String(form.get('description') ?? '').trim();
    const startsAt = utc(form.get('startsAt'));
    const endsAt = limited ? utc(form.get('endsAt')) : undefined;
    const isPublished = form.has('published');
    if (
      !title ||
      !description ||
      (limited && !endsAt) ||
      (startsAt && endsAt && startsAt >= endsAt)
    ) {
      setError('Проверьте название, описание и даты акции.');
      return;
    }
    const sameEnd = localValue(record?.endsAt) === localValue(endsAt);
    const savedEnd = sameEnd ? record?.endsAt : endsAt;
    if (
      isPublished &&
      savedEnd &&
      Date.parse(savedEnd) <= Date.now() &&
      (!record?.isPublished || !sameEnd)
    ) {
      setError('Выберите будущее время окончания для публикации.');
      return;
    }
    setError('');
    onSave({
      title,
      description,
      image: images[0],
      productIds: selected.filter((id) =>
        products.some((item) => item.id === id),
      ),
      startsAt:
        localValue(record?.startsAt) === localValue(startsAt)
          ? record?.startsAt
          : startsAt,
      endsAt: savedEnd,
      isPublished,
    });
  }

  return (
    <form className={styles.productForm} onInput={onDirty} onSubmit={submit}>
      <h2>{record ? 'Редактировать акцию' : 'Новая акция'}</h2>
      <fieldset className={styles.fields} disabled={busy || uploading}>
        <legend>Условия и срок</legend>
        <label>
          Заголовок
          <input
            name="title"
            required
            maxLength={150}
            defaultValue={record?.title}
          />
        </label>
        <label>
          Описание и условия
          <textarea
            name="description"
            rows={4}
            required
            maxLength={4000}
            defaultValue={record?.description}
          />
        </label>
        <label>
          Режим
          <select
            value={limited ? 'limited' : 'unlimited'}
            onChange={(event) => setLimited(event.target.value === 'limited')}
          >
            <option value="unlimited">Без срока окончания</option>
            <option value="limited">На определённый срок</option>
          </select>
        </label>
        <p>Даты и время вводятся по Москве.</p>
        <label>
          Начало (необязательно)
          <input
            name="startsAt"
            type="datetime-local"
            defaultValue={localValue(record?.startsAt)}
          />
        </label>
        {limited && (
          <label>
            Окончание
            <input
              name="endsAt"
              type="datetime-local"
              required
              defaultValue={localValue(record?.endsAt)}
            />
          </label>
        )}
        <label className={styles.checkLabel}>
          <input
            name="published"
            type="checkbox"
            defaultChecked={record?.isPublished}
          />{' '}
          Опубликована
        </label>
      </fieldset>
      <ProductPhotos
        images={images}
        limit={1}
        onUploading={setUploading}
        onChange={(entries) => {
          setImages(entries);
          onDirty();
        }}
      />
      <fieldset className={styles.fields} disabled={busy || uploading}>
        <legend>Связанные товары</legend>
        <label>
          Поиск товара
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {productError ? (
          <button
            className="button button--outline"
            type="button"
            onClick={() => {
              setProductError(false);
              setRetry((value) => value + 1);
            }}
          >
            Повторить загрузку товаров
          </button>
        ) : !products ? (
          <p role="status">Загружаем товары…</p>
        ) : (
          products
            .filter((item) =>
              item.name
                .toLocaleLowerCase('ru')
                .includes(query.trim().toLocaleLowerCase('ru')),
            )
            .map((item) => (
              <label key={item.id} className={styles.checkLabel}>
                <input
                  type="checkbox"
                  checked={selected.includes(item.id)}
                  disabled={
                    selected.length >= 50 && !selected.includes(item.id)
                  }
                  onChange={() =>
                    setSelected((current) =>
                      current.includes(item.id)
                        ? current.filter((id) => id !== item.id)
                        : [...current, item.id],
                    )
                  }
                />
                {item.name}
              </label>
            ))
        )}
      </fieldset>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button
          type="submit"
          className="button"
          disabled={busy || uploading || !products}
        >
          {busy ? 'Сохраняем…' : 'Сохранить акцию'}
        </button>
        <button
          type="button"
          className="button button--outline"
          disabled={busy || uploading}
          onClick={onCancel}
        >
          Отмена
        </button>
      </div>
    </form>
  );
}
