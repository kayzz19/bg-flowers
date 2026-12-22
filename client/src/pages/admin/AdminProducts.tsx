import { CatalogImage } from '../../shared/ui/CatalogImage';
import { useLocalDataRevision } from '../../shared/local/changes';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { adminCategoriesApi } from '../../entities/catalog/adminCategoriesApi';
import {
  adminProductsApi,
  type ProductInput,
} from '../../entities/catalog/adminProductsApi';
import { priceFormat } from '../../entities/catalog/filterProducts';
import type {
  Category,
  Product,
  ProductKind,
  ProductStatus,
} from '../../entities/catalog/model';
import { ProductDetails } from '../../features/catalog/ProductDetails';
import { ApiError } from '../../shared/api/http';
import { Modal } from '../../shared/ui/Modal';
import { ProductPhotos } from './ProductPhotos';
import { useDraftWarning } from './useDraftWarning';
import styles from './AdminPage.module.css';

const states = {
  available: 'В наличии',
  unavailable: 'Сейчас недоступен',
  hidden: 'Скрыт',
};
const kinds = { flower: 'Цветы поштучно', bouquet: 'Букеты и композиции' };
const seasons = ['Весна', 'Лето', 'Осень', 'Зима', 'Круглый год'];
const bouquetTags = [
  ...seasons,
  'Пастельная',
  'Белая',
  'Розовая',
  'Яркая',
  'Нежный',
  'Лаконичный',
  'Садовый',
];
const occasions = [
  'День рождения',
  'Свидание',
  'О любви',
  'Свадьба',
  'Благодарность',
  'Без повода',
];
type Loaded = { products: Product[]; categories: Category[] };

function blank(kind: ProductKind, categoryId = ''): ProductInput {
  const common = {
    name: '',
    description: '',
    categoryId,
    price: 0,
    images: [],
    status: 'hidden' as const,
    tags: [],
    colors: [],
  };
  return kind === 'flower'
    ? { ...common, kind, seasons: [] }
    : { ...common, kind, composition: [] };
}

function toInput(product: Product): ProductInput {
  // IDs and units are chosen by the API.
  const input = {
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    price: product.price,
    status: product.status,
    tags: product.tags,
    colors: product.colors,
    images: product.images,
  };
  return product.kind === 'flower'
    ? {
        ...input,
        kind: product.kind,
        seasons: product.seasons,
        vaseLifeDays: product.vaseLifeDays,
        careRecommendations: product.careRecommendations,
      }
    : {
        ...input,
        kind: product.kind,
        composition: product.composition,
        occasions: product.occasions,
      };
}

function lines(value: string) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function toggle(items: string[], item: string) {
  return items.includes(item)
    ? items.filter((value) => value !== item)
    : [...items, item];
}

export function AdminProducts({ onSessionEnd }: { onSessionEnd: () => void }) {
  const [data, setData] = useState<Loaded>();
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [kind, setKind] = useState<ProductKind>('flower');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [notice, setNotice] = useState('');
  const [requestError, setRequestError] = useState('');
  const [editor, setEditor] = useState<{ id?: string; start: ProductInput }>();
  const [preview, setPreview] = useState<Product>();
  const [deleting, setDeleting] = useState<Product>();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const request = useRef(false);

  const dataRevision = useLocalDataRevision();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      adminProductsApi.list(controller.signal),
      adminCategoriesApi.list(controller.signal),
    ]).then(
      ([products, categories]) => {
        if (!controller.signal.aborted) setData({ products, categories });
      },
      (failure: unknown) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && failure.status === 401)
          onSessionEnd();
        else setLoadError(true);
      },
    );
    return () => controller.abort();
  }, [attempt, onSessionEnd, dataRevision]);

  useDraftWarning(dirty);

  function changeEditor(next?: { id?: string; start: ProductInput }) {
    if (
      busy ||
      uploading ||
      (dirty && !window.confirm('Закрыть редактор без сохранения изменений?'))
    )
      return false;
    setEditor(next);
    setDirty(false);
    setNotice('');
    setRequestError('');
    return true;
  }

  function reportError(error: unknown) {
    const status = error instanceof ApiError ? error.status : undefined;
    if (status === 401) onSessionEnd();
    else
      setRequestError(
        error instanceof ApiError &&
          (status === 400 || status === 409) &&
          error.detail
          ? error.detail
          : status === 409
            ? 'Проверьте, что выбрана существующая категория нужного раздела.'
            : 'Операцию выполнить не удалось. Проверьте данные и повторите попытку.',
      );
  }

  async function mutate(action: () => Promise<void>) {
    if (request.current || uploading) return;
    request.current = true;
    setBusy(true);
    setRequestError('');
    setNotice('');
    try {
      await action();
    } catch (error) {
      reportError(error);
    } finally {
      request.current = false;
      setBusy(false);
    }
  }

  if (loadError)
    return (
      <>
        <p role="alert">Не удалось загрузить товары.</p>
        <button
          className="button"
          type="button"
          onClick={() => {
            setLoadError(false);
            setAttempt((value) => value + 1);
          }}
        >
          Повторить
        </button>
      </>
    );
  if (!data) return <p role="status">Загружаем товары…</p>;

  const categories = data.categories.filter(
    (category) => category.kind === kind,
  );
  const filtered = data.products.filter(
    (product) =>
      product.kind === kind &&
      (!filter || product.status === filter) &&
      product.name
        .toLocaleLowerCase('ru')
        .includes(query.trim().toLocaleLowerCase('ru')),
  );

  return (
    <div
      className={styles.categorySection}
      data-admin-dirty={dirty || undefined}
    >
      <div className={styles.actions} role="group" aria-label="Вид товара">
        {(['flower', 'bouquet'] as const).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={kind === value}
            className={`button ${kind === value ? '' : 'button--outline'}`}
            onClick={() => {
              if (kind !== value && changeEditor()) {
                setKind(value);
                setFilter('');
              }
            }}
          >
            {kinds[value]}
          </button>
        ))}
      </div>
      <div className={styles.categoryFilters}>
        <label>
          Поиск по названию
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          Статус
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">Все товары</option>
            {Object.entries(states).map(([value, name]) => (
              <option value={value} key={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="button"
          disabled={!categories.length || busy || uploading}
          onClick={() =>
            changeEditor({ start: blank(kind, categories[0]?.id) })
          }
        >
          Добавить товар
        </button>
      </div>
      {!categories.length && (
        <p>Создайте категорию для этого раздела, чтобы добавить товар.</p>
      )}
      {notice && <p role="status">{notice}</p>}
      {requestError && !deleting && (
        <p className={styles.error} role="alert">
          {requestError}
        </p>
      )}
      {editor && (
        <ProductEditor
          key={editor.id ?? 'new'}
          start={editor.start}
          categories={categories}
          busy={busy}
          onChange={setDirty}
          onUploading={setUploading}
          onCancel={() => changeEditor()}
          onSave={(input) =>
            void mutate(async () => {
              const saved = await (editor.id
                ? adminProductsApi.update(editor.id, input)
                : adminProductsApi.create(input));
              setData({
                ...data,
                products: [
                  ...data.products.filter((item) => item.id !== saved.id),
                  saved,
                ],
              });
              setEditor(undefined);
              setDirty(false);
              setNotice('Товар сохранён.');
            })
          }
        />
      )}
      {filtered.length ? (
        <ul className={styles.categoryList}>
          {filtered.map((product) => (
            <li key={product.id}>
              <div className={styles.productSummary}>
                {product.images[0] && (
                  <CatalogImage
                    src={product.images[0].url}
                    alt={product.images[0].alt}
                    width="72"
                    height="64"
                  />
                )}
                <div>
                  <strong>{product.name}</strong>
                  <p>
                    {priceFormat.format(product.price)} ·{' '}
                    {states[product.status]}
                  </p>
                </div>
              </div>
              <div className={styles.actions}>
                <button
                  className="button button--outline"
                  type="button"
                  onClick={() => setPreview(product)}
                >
                  Предпросмотр
                </button>
                <button
                  className="button button--outline"
                  type="button"
                  disabled={busy || uploading}
                  onClick={() =>
                    changeEditor({ id: product.id, start: toInput(product) })
                  }
                >
                  Редактировать
                </button>
                <button
                  className="button button--outline"
                  type="button"
                  disabled={Boolean(editor) || busy}
                  onClick={() => {
                    setRequestError('');
                    setDeleting(product);
                  }}
                >
                  Удалить
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>Товары не найдены.</p>
      )}
      {preview && (
        <ProductDetails
          product={preview}
          isDemo={false}
          onClose={() => setPreview(undefined)}
        />
      )}
      {deleting && (
        <Modal
          className={styles.confirmDialog}
          aria-labelledby="delete-product-title"
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
          onClose={() => {
            setDeleting(undefined);
            setRequestError('');
          }}
        >
          <h2 id="delete-product-title">Удалить товар «{deleting.name}»?</h2>
          {requestError && (
            <p role="alert" className={styles.error}>
              {requestError}
            </p>
          )}
          <div className={styles.actions}>
            <form method="dialog">
              <button
                className="button button--outline"
                autoFocus
                disabled={busy}
              >
                Отмена
              </button>
            </form>
            <button
              className="button button--accent"
              type="button"
              disabled={busy}
              onClick={() =>
                void mutate(async () => {
                  await adminProductsApi.remove(deleting.id);
                  setData({
                    ...data,
                    products: data.products.filter(
                      (item) => item.id !== deleting.id,
                    ),
                  });
                  setDeleting(undefined);
                  setNotice('Товар удалён.');
                })
              }
            >
              {busy ? 'Удаляем…' : 'Удалить'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ProductEditor({
  start,
  categories,
  busy,
  onCancel,
  onSave,
  onChange,
  onUploading,
}: {
  start: ProductInput;
  categories: Category[];
  busy: boolean;
  onCancel: () => void;
  onSave: (product: ProductInput) => void;
  onChange: (dirty: boolean) => void;
  onUploading: (uploading: boolean) => void;
}) {
  const [images, setImages] = useState(start.images);
  const [tags, setTags] = useState(
    start.tags.filter((tag) => bouquetTags.includes(tag)),
  );
  const [selectedSeasons, setSeasons] = useState(
    start.kind === 'flower' ? start.seasons : [],
  );
  const [selectedOccasions, setOccasions] = useState(
    start.kind === 'bouquet' ? (start.occasions ?? []) : [],
  );
  const [composition, setComposition] = useState(
    start.kind === 'bouquet'
      ? start.composition.map((text, index) => ({
          id: String(index),
          name: text,
          quantity: '',
          unit: '',
        }))
      : [],
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const locked = uploading || busy;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const rawStatus = value('status');
    const status: ProductStatus =
      rawStatus === 'available' || rawStatus === 'unavailable'
        ? rawStatus
        : 'hidden';

    if (
      !value('name') ||
      !value('description') ||
      (status !== 'hidden' && !images.length)
    ) {
      setError(
        'Заполните название и описание. Для публикации добавьте фотографию.',
      );
      return;
    }
    const input = {
      name: value('name'),
      description: value('description'),
      categoryId: value('category'),
      price: Number(value('price')),
      images,
      status,
      tags: [
        ...new Set([
          ...lines(value('tags')),
          ...(start.kind === 'bouquet' ? tags : []),
        ]),
      ],
      colors: lines(value('colors')),
    };
    setError('');
    if (start.kind === 'flower') {
      onSave({
        ...input,
        kind: 'flower',
        seasons: selectedSeasons,
        vaseLifeDays: value('vaseLife') ? Number(value('vaseLife')) : undefined,
        careRecommendations: lines(value('care')),
      });
    } else {
      onSave({
        ...input,
        kind: 'bouquet',
        occasions: selectedOccasions,
        composition: composition.flatMap(({ name, quantity, unit }) => {
          const part = name.trim();
          const measure = [quantity.trim(), unit.trim()]
            .filter(Boolean)
            .join(' ');
          return part ? [measure ? `${part} · ${measure}` : part] : [];
        }),
      });
    }
  }

  return (
    <form
      className={styles.productForm}
      onInput={() => onChange(true)}
      onSubmit={submit}
    >
      <h2>Редактор товара</h2>
      <fieldset className={styles.fields} disabled={locked}>
        <legend>Основное</legend>
        <label>
          Название
          <input
            name="name"
            required
            maxLength={150}
            defaultValue={start.name}
          />
        </label>
        <label>
          Описание
          <textarea
            name="description"
            rows={4}
            required
            maxLength={4000}
            defaultValue={start.description}
          />
        </label>
        <label>
          Категория
          <select name="category" required defaultValue={start.categoryId}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {start.kind === 'flower' ? 'Цена за стебель, ₽' : 'Цена за букет, ₽'}
          <input
            name="price"
            type="number"
            min="0"
            max="100000000"
            step="0.01"
            required
            defaultValue={start.price}
          />
        </label>
      </fieldset>
      <fieldset className={styles.fields} disabled={locked}>
        <legend>Характеристики</legend>
        <label>
          Цвета, по одному в строке
          <textarea
            name="colors"
            rows={2}
            defaultValue={start.colors.join('\n')}
          />
        </label>
        <label>
          Метки, по одной в строке
          <textarea
            name="tags"
            rows={2}
            defaultValue={start.tags
              .filter(
                (tag) => start.kind !== 'bouquet' || !bouquetTags.includes(tag),
              )
              .join('\n')}
          />
        </label>
        {start.kind === 'flower' ? (
          <>
            <ChoiceList
              title="Сезоны"
              choices={seasons}
              values={selectedSeasons}
              setValues={setSeasons}
            />
            <label>
              Стойкость, дней
              <input
                name="vaseLife"
                type="number"
                min="1"
                step="1"
                defaultValue={start.vaseLifeDays}
              />
            </label>
            <label>
              Уход, по одной рекомендации в строке
              <textarea
                name="care"
                rows={3}
                defaultValue={start.careRecommendations?.join('\n')}
              />
            </label>
          </>
        ) : (
          <>
            <ChoiceList
              title="Сезон, палитра и стиль"
              choices={bouquetTags}
              values={tags}
              setValues={setTags}
            />
            <ChoiceList
              title="Поводы"
              choices={occasions}
              values={selectedOccasions}
              setValues={setOccasions}
            />
            <fieldset className={styles.fields}>
              <legend>Состав</legend>
              {composition.map((part) => (
                <div className={styles.compositionRow} key={part.id}>
                  {(['name', 'quantity', 'unit'] as const).map((field) => (
                    <label key={field}>
                      {field === 'name'
                        ? 'Компонент'
                        : field === 'quantity'
                          ? 'Количество'
                          : 'Единица'}
                      <input
                        value={part[field]}
                        onChange={(event) =>
                          setComposition(
                            composition.map((entry) =>
                              entry.id === part.id
                                ? { ...entry, [field]: event.target.value }
                                : entry,
                            ),
                          )
                        }
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    className="button button--outline"
                    onClick={() => {
                      setComposition(
                        composition.filter((entry) => entry.id !== part.id),
                      );
                      onChange(true);
                    }}
                  >
                    Убрать
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="button button--outline"
                onClick={() => {
                  setComposition([
                    ...composition,
                    {
                      id: crypto.randomUUID(),
                      name: '',
                      quantity: '',
                      unit: '',
                    },
                  ]);
                  onChange(true);
                }}
              >
                Добавить компонент
              </button>
            </fieldset>
          </>
        )}
      </fieldset>
      <ProductPhotos
        images={images}
        onChange={(value) => {
          setImages(value);
          onChange(true);
        }}
        onUploading={(value) => {
          setUploading(value);
          onUploading(value);
        }}
      />
      <fieldset className={styles.fields} disabled={locked}>
        <legend>Публикация</legend>
        <label>
          Статус
          <select name="status" defaultValue={start.status}>
            {Object.entries(states).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button type="submit" className="button" disabled={locked}>
          {busy ? 'Сохраняем…' : 'Сохранить товар'}
        </button>
        <button
          type="button"
          className="button button--outline"
          disabled={locked}
          onClick={onCancel}
        >
          Отмена
        </button>
      </div>
    </form>
  );
}

function ChoiceList({
  title,
  choices,
  values,
  setValues,
}: {
  title: string;
  choices: string[];
  values: string[];
  setValues: (values: string[]) => void;
}) {
  return (
    <fieldset className={styles.choices}>
      <legend>{title}</legend>
      {choices.map((choice) => (
        <label key={choice}>
          <input
            type="checkbox"
            checked={values.includes(choice)}
            onChange={() => setValues(toggle(values, choice))}
          />
          {choice}
        </label>
      ))}
    </fieldset>
  );
}
