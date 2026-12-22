import { CatalogImage } from '../../shared/ui/CatalogImage';
import { useRef, useState } from 'react';
import cover from '../../assets/figma/warm-bouquet.jpg';
import {
  filterProducts,
  priceFormat,
} from '../../entities/catalog/filterProducts';
import type {
  Bouquet,
  Category,
  ProductQuery,
} from '../../entities/catalog/model';
import {
  bouquetOptions,
  catalogSeasons,
  starterCategoryIds,
} from '../../entities/catalog/options';
import { useCatalog } from '../../features/catalog/catalogContext';
import { CatalogStatus } from '../../features/catalog/CatalogStatus';
import { ProductCard } from '../../features/catalog/ProductCard';
import { ProductGrid } from '../../features/catalog/ProductGrid';
import styles from './BouquetsPage.module.css';

const budgets = [
  { label: 'До 3 000 ₽', max: 3000 },
  { label: '3 000–5 000 ₽', min: 3000, max: 5000 },
  { label: '5 000–7 000 ₽', min: 5000, max: 7000 },
  { label: 'От 7 000 ₽', min: 7000 },
];

const pickerOptions = [
  {
    name: 'occasion',
    label: 'Повод',
    options: [
      'День рождения',
      'Свидание',
      'О любви',
      'Свадьба',
      'Благодарность',
      'Без повода',
      'Другой повод',
    ],
  },
  {
    name: 'budget',
    label: 'Бюджет',
    options: [...budgets.map(({ label }) => label), 'Неважно'],
  },
  {
    name: 'palette',
    label: 'Палитра · по желанию',
    options: ['Пастельная', 'Белая', 'Розовая', 'Яркая'],
  },
  {
    name: 'style',
    label: 'Стиль · по желанию',
    options: ['Нежный', 'Лаконичный', 'Садовый'],
  },
];

function visiblePickerOptions(
  name: string,
  defaults: string[],
  products: Bouquet[],
) {
  if (name !== 'occasion' && name !== 'palette' && name !== 'style')
    return defaults;
  return [
    ...defaults,
    ...bouquetOptions[name].filter(
      (option) =>
        !defaults.includes(option) &&
        products.some((product) =>
          (name === 'occasion' ? product.occasions : product.tags)?.includes(
            option,
          ),
        ),
    ),
  ];
}

function BouquetPicker({ products }: { products: Bouquet[] }) {
  const { openProduct, openContact } = useCatalog();
  const [selection, setSelection] = useState<FormData>();
  const budget = budgets.find(
    ({ label }) => label === selection?.get('budget'),
  );
  const occasion = selection?.get('occasion');
  const qualities = [selection?.get('palette'), selection?.get('style')];
  const results =
    selection &&
    products.filter(
      (product) =>
        (!occasion ||
          occasion === 'Другой повод' ||
          product.occasions?.includes(String(occasion))) &&
        (!budget?.min || product.price >= budget.min) &&
        (!budget?.max || product.price <= budget.max) &&
        qualities.every(
          (value) => !value || product.tags.includes(String(value)),
        ),
    );

  return (
    <section className={styles.picker} aria-labelledby="picker-heading">
      <div className="container">
        <h2 id="picker-heading" data-reveal>
          Есть повод. Найдётся букет.
        </h2>
        <p>Можно выбрать только повод или добавить бюджет, палитру и стиль.</p>
        <form
          className={styles.pickerForm}
          data-reveal
          onReset={() => setSelection(undefined)}
          onSubmit={(event) => {
            event.preventDefault();
            setSelection(new FormData(event.currentTarget));
          }}
        >
          {pickerOptions.map(({ name, label, options }) => (
            <fieldset key={name}>
              <legend>{label}</legend>
              <div>
                {visiblePickerOptions(name, options, products).map((option) => (
                  <label key={option}>
                    <input type="radio" name={name} value={option} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <div className={styles.actions}>
            <button type="submit" className="button button--accent">
              Подобрать букет
            </button>
            <button
              type="button"
              className="button button--outline"
              onClick={openContact}
            >
              Помогите выбрать
            </button>
            <button type="reset" className="button button--outline">
              Сбросить
            </button>
          </div>
        </form>
        {results && (
          <div className={styles.recommendations} data-motion-state>
            <h3>Вашему настроению подойдут</h3>
            <p role="status">
              {results.length
                ? `Найдено: ${results.length}`
                : 'Пока нет совпадений. Попробуйте изменить пожелания.'}
            </p>
            <div className={styles.recommendationGrid} data-motion-stagger>
              {results.map((product) => (
                <article key={product.id} data-reveal>
                  {product.images[0] && (
                    <CatalogImage
                      src={product.images[0].url}
                      alt={product.images[0].alt}
                      loading="lazy"
                    />
                  )}
                  <div>
                    <h4>{product.name}</h4>
                    <p>{priceFormat.format(product.price)}</p>
                    <button
                      className="button button--outline"
                      type="button"
                      onClick={() => openProduct(product)}
                    >
                      Подробнее ↗
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function BouquetCatalog({
  products,
  categories,
}: {
  products: Bouquet[];
  categories: Category[];
}) {
  const { isDemo, openContact } = useCatalog();
  const [category, setCategory] = useState('');
  const [palette, setPalette] = useState('');
  const [season, setSeason] = useState('');
  const [price, setPrice] = useState('');
  const [sort, setSort] = useState<ProductQuery['sort']>();
  const priceFilter = useRef<HTMLSelectElement>(null);
  const budget = budgets.find(({ label }) => label === price);
  const filtered = filterProducts(products, categories, {
    category,
    color: palette,
    season,
    priceMin: budget?.min,
    priceMax: budget?.max,
    sort,
  });
  const colors = [...new Set(products.flatMap(({ colors }) => colors))];
  const seasons = catalogSeasons.filter((label) =>
    products.some(({ tags }) => tags.includes(label)),
  );
  const hasFilters = Boolean(category || palette || season || price || sort);

  function resetFilters() {
    setCategory('');
    setPalette('');
    setSeason('');
    setPrice('');
    setSort(undefined);
    priceFilter.current?.focus();
  }

  return (
    <>
      <section
        id="bouquet-catalog"
        className={`container ${styles.catalog}`}
        aria-labelledby="bouquet-heading"
      >
        <div className={styles.heading} data-reveal>
          <h2 id="bouquet-heading">Каждому чувству — свой букет</h2>
          <p>Выберите настроение, а не только цветы</p>
        </div>
        <div className={styles.chips}>
          {[
            { id: '', name: 'Все букеты' },
            ...categories.filter(
              ({ id }) =>
                !starterCategoryIds.has(id) ||
                products.some(({ categoryId }) => categoryId === id),
            ),
          ].map(({ id, name }) => (
            <button
              type="button"
              key={id}
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className={styles.filters}>
          <select
            ref={priceFilter}
            aria-label="Цена за букет"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          >
            <option value="">Цена за букет</option>
            {budgets.map(({ label }) => (
              <option key={label}>{label}</option>
            ))}
          </select>
          <select
            aria-label="Палитра"
            value={palette}
            onChange={(event) => setPalette(event.target.value)}
          >
            <option value="">Палитра</option>
            {colors.map((color) => (
              <option key={color}>{color}</option>
            ))}
          </select>
          <select
            aria-label="Сезон"
            disabled={seasons.length === 0}
            value={season}
            onChange={(event) => setSeason(event.target.value)}
          >
            <option value="">Сезон</option>
            {seasons.map((label) => (
              <option key={label}>{label}</option>
            ))}
          </select>
          <select
            aria-label="Сортировка"
            value={sort ?? ''}
            onChange={(event) => {
              const value = event.target.value;
              setSort(
                value === 'price-asc' ||
                  value === 'price-desc' ||
                  value === 'name'
                  ? value
                  : undefined,
              );
            }}
          >
            <option value="">Сначала популярные</option>
            <option value="price-asc">Сначала дешевле</option>
            <option value="price-desc">Сначала дороже</option>
            <option value="name">По названию А–Я</option>
          </select>
        </div>
        <div className={styles.filterSummary}>
          <p className={styles.count} role="status">
            Букеты: {filtered.length} · Состав и стоимость уточняйте у флориста
          </p>
          <button
            className="button button--outline"
            type="button"
            onClick={resetFilters}
            disabled={!hasFilters}
          >
            Сбросить фильтры
          </button>
        </div>
        <div className={styles.availability} data-reveal>
          <p>
            Соберём с заботой. Наличие цветов и точный состав уточните у
            флориста.
          </p>
          <button type="button" onClick={openContact}>
            Уточнить ↗
          </button>
        </div>
        {filtered.length ? (
          <ProductGrid className={styles.cards} products={filtered}>
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} compact bouquet />
            ))}
          </ProductGrid>
        ) : (
          <div className={styles.empty}>
            <p className={styles.count}>
              {products.length
                ? 'По выбранным фильтрам букеты не найдены.'
                : 'В каталоге пока нет букетов.'}
            </p>
            {hasFilters && (
              <button
                className="button button--outline"
                type="button"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </button>
            )}
          </div>
        )}
        {isDemo && (
          <p className={styles.count}>Цены и составы приведены для макета.</p>
        )}
      </section>
      <BouquetPicker products={products} />
    </>
  );
}

export function BouquetsPage() {
  const { state, openContact } = useCatalog();

  return (
    <>
      <section className={`container ${styles.hero}`}>
        <div>
          <p className={styles.label}>Букеты и композиции</p>
          <h1 data-motion-hero>
            Вместо
            <br /> тысячи слов.
          </h1>
          <p data-motion-hero data-motion-index="1">
            Собираем букеты для признаний, встреч и самых тихих моментов.
          </p>
          <a
            className="button button--accent"
            href="#bouquet-catalog"
            data-motion-hero
            data-motion-index="2"
          >
            Найти свой букет ↗
          </a>
        </div>
        <img
          src={cover}
          alt="Тёплый букет с персиковыми и розовыми цветами"
          fetchPriority="high"
          data-motion-hero="image"
        />
      </section>
      {state.status === 'ready' ? (
        <BouquetCatalog
          products={state.products.filter(
            (product) => product.kind === 'bouquet',
          )}
          categories={state.categories.filter(({ kind }) => kind === 'bouquet')}
        />
      ) : (
        <section id="bouquet-catalog" className="container">
          <CatalogStatus />
        </section>
      )}
      <section className={`container ${styles.help}`}>
        <div>
          <h2>Не знаете, что выбрать?</h2>
          <p>Расскажите о человеке — флорист предложит подходящее сочетание.</p>
        </div>
        <button type="button" className="button" onClick={openContact}>
          Поговорить с флористом ↗
        </button>
      </section>
    </>
  );
}
