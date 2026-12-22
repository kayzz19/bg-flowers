import { useLocalDataRevision } from '../../shared/local/changes';
import { useEffect, useState } from 'react';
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
import { EditorWizard, type DraftResult } from './EditorWizard';
import { ProductPhotos } from './ProductPhotos';
import styles from './AdminPage.module.css';

type PromotionDraft = {
  input: Omit<Promotion, 'id'>;
  status: ReturnType<typeof promotionStatus>;
};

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
  if (typeof value !== 'string' || !value) return undefined;
  const date = new Date(`${value}:00+03:00`);
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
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

  function schedule(form: FormData) {
    const rawStart = form.get('startsAt');
    const startsAt = utc(rawStart);
    const endsAt = limited ? utc(form.get('endsAt')) : undefined;
    const sameEnd = localValue(record?.endsAt) === localValue(endsAt);
    return {
      invalidDate: (Boolean(rawStart) && !startsAt) || (limited && !endsAt),
      startsAt:
        localValue(record?.startsAt) === localValue(startsAt)
          ? record?.startsAt
          : startsAt,
      endsAt: sameEnd ? record?.endsAt : endsAt,
      isPublished: form.has('published'),
      sameEnd,
    };
  }

  function validateSchedule(form: FormData) {
    const { invalidDate, startsAt, endsAt, isPublished, sameEnd } =
      schedule(form);
    if (invalidDate) return 'Проверьте даты акции.';
    if (startsAt && endsAt && startsAt >= endsAt)
      return 'Окончание акции должно быть позже её начала.';
    if (
      isPublished &&
      endsAt &&
      Date.parse(endsAt) <= Date.now() &&
      (!record?.isPublished || !sameEnd)
    )
      return 'Выберите будущее время окончания для публикации.';
  }

  function createDraft(form: FormData): DraftResult<PromotionDraft> {
    const title = String(form.get('title') ?? '').trim();
    const description = String(form.get('description') ?? '').trim();
    if (!title || !description)
      return { error: 'Заполните заголовок и условия акции.', step: 0 };
    const scheduleError = validateSchedule(form);
    if (scheduleError) return { error: scheduleError, step: 1 };
    if (!products)
      return {
        error: 'Дождитесь загрузки каталога или повторите запрос.',
        step: 3,
      };
    const { startsAt, endsAt, isPublished } = schedule(form);
    const input: Omit<Promotion, 'id'> = {
      title,
      description,
      image: images[0],
      productIds: selected.filter((id) =>
        products.some((item) => item.id === id),
      ),
      startsAt,
      endsAt,
      isPublished,
    };
    return {
      value: {
        input,
        status: promotionStatus({ ...input, id: 'preview' }, Date.now()),
      },
    };
  }

  return (
    <EditorWizard
      title={record ? 'Редактировать акцию' : 'Новая акция'}
      busy={busy}
      uploading={uploading}
      saveLabel="Сохранить акцию"
      createDraft={createDraft}
      onDirty={onDirty}
      onCancel={onCancel}
      onSave={(draft) => onSave(draft.input)}
      preview={(draft) => (
        <>
          <p>Статус на витрине: {statuses[draft.status]}.</p>
          <div className={styles.promotionPreviewCard}>
            <PromotionCard
              promotion={{ ...draft.input, id: 'preview' }}
              products={products}
            />
          </div>
        </>
      )}
      steps={[
        {
          title: 'Условия',
          content: (
            <fieldset className={styles.fields} aria-label="Условия">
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
            </fieldset>
          ),
        },
        {
          title: 'Срок и публикация',
          validate: validateSchedule,
          content: (
            <fieldset className={styles.fields} aria-label="Срок и публикация">
              <label>
                Режим
                <select
                  value={limited ? 'limited' : 'unlimited'}
                  onChange={(event) =>
                    setLimited(event.target.value === 'limited')
                  }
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
              <div hidden={!limited}>
                <label>
                  Окончание
                  <input
                    name="endsAt"
                    type="datetime-local"
                    required
                    disabled={!limited}
                    defaultValue={localValue(record?.endsAt)}
                  />
                </label>
              </div>
              <label className={styles.checkLabel}>
                <input
                  name="published"
                  type="checkbox"
                  defaultChecked={record?.isPublished}
                />{' '}
                Опубликована
              </label>
            </fieldset>
          ),
        },
        {
          title: 'Баннер',
          content: (
            <ProductPhotos
              images={images}
              limit={1}
              onUploading={setUploading}
              onChange={(entries) => {
                setImages(entries);
                onDirty();
              }}
            />
          ),
        },
        {
          title: 'Товары',
          content: (
            <fieldset className={styles.fields} aria-label="Связанные товары">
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
          ),
        },
      ]}
    />
  );
}
