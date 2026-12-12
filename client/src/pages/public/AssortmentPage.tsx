import { Link, useSearchParams } from 'react-router';
import type { ProductKind } from '../../entities/catalog/model';
import {
  cleanSearchQuery,
  searchProducts,
} from '../../entities/catalog/searchProducts';
import { useCatalog } from '../../features/catalog/catalogContext';
import { CatalogStatus } from '../../features/catalog/CatalogStatus';
import { ProductCard } from '../../features/catalog/ProductCard';
import { ProductGrid } from '../../features/catalog/ProductGrid';
import { SearchBox } from '../../features/search/SearchBox';
import { routes } from '../../shared/config/routes';
import styles from './AssortmentPage.module.css';

const recommendations = ['pink-mondial', 'warm-confession', 'garden-letter'];
const resultKinds: { value: ProductKind | ''; label: string }[] = [
  { value: '', label: 'Всё' },
  { value: 'flower', label: 'Цветы' },
  { value: 'bouquet', label: 'Букеты' },
];

export function SearchPage() {
  const { state, isDemo } = useCatalog();
  const [params, setParams] = useSearchParams();
  const query = cleanSearchQuery(params.get('q') ?? '');
  const category = params.get('category') ?? undefined;
  const kind =
    resultKinds.find(({ value }) => value === params.get('kind'))?.value ?? '';
  const matches =
    state.status === 'ready' && query
      ? searchProducts(state.products, state.categories, query, category)
      : [];
  const products = query
    ? matches.filter((product) => !kind || product.kind === kind)
    : state.status === 'ready'
      ? recommendations.flatMap((id) =>
          state.products.filter((product) => product.id === id),
        )
      : [];

  return (
    <>
      <section className={`container ${styles.searchHeader}`}>
        <nav className={styles.label} aria-label="Хлебные крошки">
          <Link to={routes.catalog}>Главная</Link> /{' '}
          <span aria-current="page">Поиск</span>
        </nav>
        <h1 data-motion-hero>
          {query ? 'Цветы по вашему запросу.' : 'Найдётся ваш цветок.'}
        </h1>
        {query ? (
          <p>
            По запросу «{query}»
            {state.status === 'ready' && ` найдено: ${matches.length}`}
          </p>
        ) : (
          <p>
            Ищите по названию, составу, категории или настроению — во всём
            ассортименте.
          </p>
        )}
        <SearchBox key={query} initialQuery={query} inline={Boolean(query)} />
      </section>
      <section
        className={`container ${styles.content}`}
        aria-labelledby="results-heading"
      >
        <h2 id="results-heading">
          {query ? 'Результаты поиска' : 'Вдохновение для поиска'}
        </h2>
        {state.status !== 'ready' ? (
          <CatalogStatus />
        ) : (
          <>
            {matches.length > 0 && (
              <div
                className={styles.resultKinds}
                aria-label="Тип товара"
                role="group"
              >
                {resultKinds.map(({ value, label }) => (
                  <button
                    className={`button ${kind === value ? '' : 'button--outline'}`}
                    type="button"
                    key={label}
                    aria-pressed={kind === value}
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      if (value) next.set('kind', value);
                      else next.delete('kind');
                      setParams(next);
                    }}
                  >
                    {label} ·{' '}
                    {value
                      ? matches.filter((item) => item.kind === value).length
                      : matches.length}
                  </button>
                ))}
              </div>
            )}
            {products.length > 0 ? (
              <>
                <ProductGrid
                  className={`${styles.cards} ${styles.searchCards}`}
                  products={products}
                >
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} compact />
                  ))}
                </ProductGrid>
                {isDemo && (
                  <p className={styles.note}>Цены — примеры для макета.</p>
                )}
              </>
            ) : query ? (
              <div className={styles.empty} data-motion-state>
                <h3>
                  {matches.length
                    ? 'В этом разделе совпадений нет'
                    : 'Ничего не найдено'}
                </h3>
                <p>
                  Попробуйте другое название, уберите часть слов или посмотрите
                  каталог.
                </p>
                <div className={styles.actions}>
                  <Link to={routes.search} className="button button--outline">
                    Очистить поиск
                  </Link>
                  <Link to={routes.catalog} className="button">
                    Выбрать цветы ↗
                  </Link>
                </div>
              </div>
            ) : (
              <p>Введите название цветка или букета.</p>
            )}
          </>
        )}
      </section>
    </>
  );
}

export function FavoritesPage() {
  const { state, favoriteIds, clearFavorites, isDemo, openContact } =
    useCatalog();
  const products =
    state.status === 'ready'
      ? state.products.filter(({ id }) => favoriteIds.includes(id))
      : [];
  const empty = state.status === 'ready' && !products.length;
  const suggested =
    state.status === 'ready'
      ? recommendations.flatMap((id) =>
          state.products.filter((product) => product.id === id),
        )
      : [];

  return (
    <>
      <section className={styles.hero}>
        <div className="container">
          <p className={styles.label}>Избранное</p>
          <h1 data-motion-hero>
            {empty
              ? 'Здесь начнётся ваша подборка.'
              : 'То, что тронуло сердце.'}
          </h1>
          <p>
            {empty
              ? 'В избранном пока нет цветов. Нажмите на сердечко в каталоге, чтобы сохранить то, что понравилось.'
              : 'Сохраняйте цветы и букеты, чтобы вернуться к ним в нужный момент.'}
          </p>
          {empty && (
            <div className={styles.actions}>
              <Link to={routes.catalog} className="button">
                Выбрать цветы ↗
              </Link>
              <Link to={routes.bouquets} className="button button--outline">
                Посмотреть букеты ↗
              </Link>
            </div>
          )}
        </div>
      </section>
      {state.status !== 'ready' && (
        <section className={`container ${styles.content}`}>
          <CatalogStatus />
        </section>
      )}
      {state.status === 'ready' &&
        (products.length > 0 || suggested.length > 0) && (
          <section
            className={`container ${styles.content}`}
            aria-labelledby="favorites-heading"
          >
            <div className={styles.heading}>
              <h2 id="favorites-heading">
                {empty ? 'С чего хочется начать?' : 'Сохранённые товары'}
              </h2>
              {!empty && (
                <button
                  type="button"
                  className="button button--outline"
                  onClick={clearFavorites}
                >
                  Очистить список
                </button>
              )}
            </div>
            <ProductGrid
              className={styles.cards}
              variant={empty ? 'suggested' : 'saved'}
              products={empty ? suggested : products}
            >
              {(empty ? suggested : products).map((product) => (
                <ProductCard key={product.id} product={product} compact />
              ))}
            </ProductGrid>
            {isDemo && (
              <p className={styles.note}>
                Цены — примеры для макета. Наличие и состав подтвердит флорист.
              </p>
            )}
          </section>
        )}
      {products.length > 0 && (
        <section className={styles.favoritesNote} data-reveal>
          <div className="container">
            <h2>Красивое решение — вместе.</h2>
            <p>
              Покажите флористу понравившиеся букеты. Обсудим оттенки, сезонные
              цветы и ваш повод.
            </p>
            <button className="button" type="button" onClick={openContact}>
              Обсудить выбор с флористом ↗
            </button>
          </div>
        </section>
      )}
    </>
  );
}
