import { starterCategoryIds } from '../../entities/catalog/options';
import { useState } from 'react';
import { Link } from 'react-router';
import searchIcon from '../../assets/figma/search.svg';
import {
  filterProducts,
  priceFormat,
} from '../../entities/catalog/filterProducts';
import type {
  Category,
  Product,
  ProductQuery,
} from '../../entities/catalog/model';
import { routes } from '../../shared/config/routes';
import { useCatalog } from './catalogContext';
import { CatalogStatus } from './CatalogStatus';
import { ProductCard } from './ProductCard';
import { ProductGrid } from './ProductGrid';
import styles from './Catalog.module.css';

const sortOptions = [
  { value: 'price-asc', label: 'Сначала дешевле' },
  { value: 'price-desc', label: 'Сначала дороже' },
  { value: 'name', label: 'По названию А–Я' },
] as const;

const flowerCount = new Intl.PluralRules('ru');
const countWords: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'цветок',
  few: 'цветка',
  many: 'цветов',
  other: 'цветка',
};

function PriceFilter({
  onApply,
  range,
}: {
  onApply: (next: Pick<ProductQuery, 'priceMin' | 'priceMax'>) => void;
  range: Pick<ProductQuery, 'priceMin' | 'priceMax'>;
}) {
  const [message, setMessage] = useState('');
  return (
    <details className={styles.priceFilter}>
      <summary>Цена</summary>
      <form
        className={styles.pricePanel}
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const minimum = String(data.get('min') ?? '');
          const maximum = String(data.get('max') ?? '');
          if (minimum && maximum && Number(minimum) > Number(maximum)) {
            setMessage('Цена «до» должна быть не меньше цены «от».');
            return;
          }
          setMessage('');
          onApply({
            priceMin: minimum ? Number(minimum) : undefined,
            priceMax: maximum ? Number(maximum) : undefined,
          });
          form.closest('details')?.removeAttribute('open');
        }}
      >
        <label>
          От, ₽
          <input
            type="number"
            name="min"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={range.priceMin}
          />
        </label>
        <label>
          До, ₽
          <input
            type="number"
            name="max"
            min="0"
            step="0.01"
            inputMode="decimal"
            defaultValue={range.priceMax}
            aria-invalid={Boolean(message)}
          />
        </label>
        {message && <p role="alert">{message}</p>}
        <button className="button" type="submit">
          Применить
        </button>
      </form>
    </details>
  );
}

function FlowerFilters({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const [filters, setFilters] = useState<ProductQuery>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [priceVersion, resetPrice] = useState(0);
  const { isDemo } = useCatalog();
  const matches = filterProducts(products, categories, {
    ...filters,
    kind: 'flower',
  });
  const flowers = products.filter((product) => product.kind === 'flower');
  const types = categories.filter(
    ({ id, kind }) =>
      kind === 'flower' &&
      (!starterCategoryIds.has(id) ||
        flowers.some((flower) => flower.categoryId === id)),
  );
  const colors = [...new Set(flowers.flatMap((flower) => flower.colors))];
  const seasons = [...new Set(flowers.flatMap((flower) => flower.seasons))];

  function clearFilters() {
    setFilters({});
    resetPrice((version) => version + 1);
  }

  return (
    <>
      <div className={styles.toolbar}>
        <label className={styles.searchBox}>
          <img src={searchIcon} alt="" />
          <input
            type="search"
            aria-label="Поиск по каталогу цветов"
            placeholder="Название цветка или настроение"
            value={filters.query ?? ''}
            onChange={(event) =>
              setFilters({ ...filters, query: event.target.value })
            }
          />
        </label>
        <div className={styles.mobileControls}>
          <button
            type="button"
            className="button button--outline"
            aria-expanded={filtersOpen}
            aria-controls="flower-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            Фильтры
          </button>
        </div>
        <div
          className={styles.filterFields}
          id="flower-filters"
          data-open={filtersOpen}
        >
          <select
            aria-label="Категория"
            value={filters.category ?? ''}
            onChange={(event) =>
              setFilters({
                ...filters,
                category: event.target.value || undefined,
              })
            }
          >
            <option value="">Категория</option>
            {types.map(({ name, id }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Цвет"
            value={filters.color ?? ''}
            onChange={(event) =>
              setFilters({ ...filters, color: event.target.value || undefined })
            }
          >
            <option value="">Цвет</option>
            {colors.map((color) => (
              <option key={color}>{color}</option>
            ))}
          </select>
          <PriceFilter
            key={priceVersion}
            range={filters}
            onApply={(range) => setFilters({ ...filters, ...range })}
          />
          <select
            aria-label="Сезон"
            value={filters.season ?? ''}
            onChange={(event) =>
              setFilters({
                ...filters,
                season: event.target.value || undefined,
              })
            }
          >
            <option value="">Сезон</option>
            {seasons.map((season) => (
              <option key={season}>{season}</option>
            ))}
          </select>
        </div>
        <div className={styles.chips} aria-label="Быстрые категории">
          {[{ id: '', name: 'Все цветы' }, ...types].map(({ id, name }) => (
            <button
              type="button"
              key={id}
              aria-pressed={(filters.category ?? '') === id}
              onClick={() =>
                setFilters({ ...filters, category: id || undefined })
              }
            >
              {name}
            </button>
          ))}
        </div>
        <p className={styles.resultCount} role="status">
          {matches.length}{' '}
          {countWords[flowerCount.select(matches.length)] ?? 'цветов'}
          <span> · цена за стебель</span>
        </p>
        <select
          className={styles.sort}
          aria-label="Сортировка"
          value={filters.sort ?? ''}
          onChange={(event) =>
            setFilters({
              ...filters,
              sort: sortOptions.find(
                ({ value }) => value === event.target.value,
              )?.value,
            })
          }
        >
          <option value="">Сначала популярные</option>
          {sortOptions.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {(filters.query?.trim() ||
        filters.category ||
        filters.color ||
        filters.season ||
        filters.priceMin !== undefined ||
        filters.priceMax !== undefined) && (
        <div className={styles.activeFilters}>
          {filters.query?.trim() && (
            <button
              type="button"
              onClick={() => setFilters({ ...filters, query: undefined })}
            >
              Поиск: «{filters.query.trim()}» ×
            </button>
          )}
          {filters.color && (
            <button
              type="button"
              onClick={() => setFilters({ ...filters, color: undefined })}
            >
              {filters.color} ×
            </button>
          )}
          {filters.season && (
            <button
              type="button"
              onClick={() => setFilters({ ...filters, season: undefined })}
            >
              {filters.season} ×
            </button>
          )}
          {(filters.priceMin !== undefined ||
            filters.priceMax !== undefined) && (
            <button
              type="button"
              onClick={() => {
                setFilters({
                  ...filters,
                  priceMin: undefined,
                  priceMax: undefined,
                });
                resetPrice((value) => value + 1);
              }}
            >
              {filters.priceMin !== undefined &&
                `От ${priceFormat.format(filters.priceMin)} `}
              {filters.priceMax !== undefined &&
                `До ${priceFormat.format(filters.priceMax)} `}{' '}
              ×
            </button>
          )}
          <button type="button" onClick={clearFilters}>
            Сбросить всё
          </button>
        </div>
      )}

      {matches.length ? (
        <ProductGrid className={styles.cardGrid} products={matches}>
          {matches.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </ProductGrid>
      ) : (
        <div className={styles.empty} data-motion-state>
          <h3>
            {flowers.length
              ? 'Пока ни одного совпадения'
              : 'Сейчас каталог обновляется'}
          </h3>
          <p>
            {flowers.length
              ? 'Попробуйте другое название или уберите часть условий.'
              : 'Уточните наличие у флориста.'}
          </p>
          {flowers.length > 0 && (
            <button className="button" type="button" onClick={clearFilters}>
              Сбросить фильтры
            </button>
          )}
        </div>
      )}
      <div className={styles.catalogFoot}>
        <Link className="button" to={routes.contact}>
          Помогите выбрать цветы ↗
        </Link>
        <p className={styles.finePrint}>
          * Стойкость зависит от свежести, температуры и ухода.
          {isDemo && ' Цены — пример для макета.'}
        </p>
      </div>
    </>
  );
}

export function FlowerCatalog() {
  const { state } = useCatalog();

  return (
    <section
      className={`container ${styles.catalog}`}
      id="flower-catalog"
      aria-labelledby="flower-heading"
    >
      <div className={styles.sectionHeading} data-reveal>
        <h2 id="flower-heading">Найдите свой цветок</h2>
        <p>Соберите букет по одному стеблю</p>
      </div>
      {state.status === 'ready' ? (
        <FlowerFilters
          products={state.products}
          categories={state.categories}
        />
      ) : (
        <CatalogStatus />
      )}
    </section>
  );
}
