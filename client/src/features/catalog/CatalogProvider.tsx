import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { CatalogApi } from '../../entities/catalog/api';
import type { Product } from '../../entities/catalog/model';
import { routes } from '../../shared/config/routes';
import { StoreContacts } from '../../shared/ui/StoreContacts';
import { CatalogContext, type CatalogState } from './catalogContext';
import { CatalogStatus } from './CatalogStatus';
import { Dialog } from './Dialog';
import { ProductDetails } from './ProductDetails';
import { productLinkParam } from './productLink';
import styles from './Catalog.module.css';

const storageKey = 'bogorodskie-flowers:favorites';
const recentBouquetsKey = 'bogorodskie-flowers:recent-bouquets';
const recentBouquetsLimit = 6;

function loadProductIds(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved)
      ? [...new Set(saved.filter((id): id is string => typeof id === 'string'))]
      : [];
  } catch {
    return [];
  }
}

type Overlay =
  | { kind: 'product' | 'remove'; product: Product }
  | { kind: 'contact' | 'clear' };

export function CatalogProvider({
  api,
  isDemo,
  children,
}: {
  api: CatalogApi;
  isDemo: boolean;
  children: ReactNode;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [state, setState] = useState<CatalogState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState(() =>
    loadProductIds(storageKey),
  );
  const [recentBouquetIds, setRecentBouquetIds] = useState(() =>
    loadProductIds(recentBouquetsKey).slice(0, recentBouquetsLimit),
  );
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [notice, setNotice] = useState<{ message: string; link?: boolean }>();
  const linkedId = new URLSearchParams(location.search).get(productLinkParam);
  const linkedProduct =
    linkedId && state.status === 'ready'
      ? state.products.find(({ id }) => id === linkedId)
      : undefined;
  const activeProduct = overlay
    ? overlay.kind === 'product'
      ? overlay.product
      : undefined
    : linkedProduct;

  useEffect(() => {
    const request = new AbortController();
    const { signal } = request;

    Promise.all([api.listProducts({}, signal), api.listCategories(signal)])
      .then(([products, categories]) => {
        if (!signal.aborted) {
          setState({
            status: 'ready',
            products: products.filter(({ status }) => status !== 'hidden'),
            categories,
          });
        }
      })
      .catch(() => {
        if (!signal.aborted) setState({ status: 'error' });
      });

    return () => request.abort();
  }, [api, attempt]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(favoriteIds));
    } catch {
      // The list remains usable for the current visit if storage is unavailable.
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(recentBouquetsKey, JSON.stringify(recentBouquetIds));
    } catch {
      // The browsing history is available for the current visit.
    }
  }, [recentBouquetIds]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(undefined), 5500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function toggleFavorite(product: Product) {
    if (favoriteIds.includes(product.id)) {
      setOverlay({ kind: 'remove', product });
      return;
    }
    setFavoriteIds((ids) =>
      ids.includes(product.id) ? ids : [...ids, product.id],
    );
    setNotice({ message: 'Сохранено в избранное', link: true });
  }

  const closeOverlay = () => setOverlay(null);

  function closeProductLink() {
    const search = new URLSearchParams(location.search);
    search.delete(productLinkParam);
    navigate(
      {
        pathname: location.pathname,
        search: search.toString(),
        hash: location.hash,
      },
      { replace: true, state: location.state },
    );
  }

  return (
    <CatalogContext.Provider
      value={{
        state,
        isDemo,
        favoriteIds,
        recentBouquetIds,
        toggleFavorite,
        retry: () => {
          setState({ status: 'loading' });
          setAttempt((value) => value + 1);
        },
        openProduct: (product) => {
          if (product.kind === 'bouquet') {
            setRecentBouquetIds((ids) =>
              [product.id, ...ids.filter((id) => id !== product.id)].slice(
                0,
                recentBouquetsLimit,
              ),
            );
          }
          setOverlay({ kind: 'product', product });
        },
        openContact: () => setOverlay({ kind: 'contact' }),
        clearFavorites: () => setOverlay({ kind: 'clear' }),
      }}
    >
      {children}
      {activeProduct && (
        <ProductDetails
          key={activeProduct.id}
          product={activeProduct}
          isDemo={isDemo}
          onClose={overlay ? closeOverlay : closeProductLink}
          onContact={() => {
            if (!overlay) closeProductLink();
            setOverlay({ kind: 'contact' });
          }}
        />
      )}
      {!overlay && linkedId !== null && !linkedProduct && (
        <Dialog
          title={
            state.status === 'ready' ? 'Товар не найден' : 'Товар по ссылке'
          }
          onClose={closeProductLink}
          closeButton
        >
          {state.status === 'ready' ? (
            <p>Проверьте ссылку или выберите другой товар в каталоге.</p>
          ) : (
            <CatalogStatus />
          )}
        </Dialog>
      )}
      {overlay?.kind === 'contact' && (
        <Dialog title="Выберите магазин" onClose={closeOverlay}>
          <StoreContacts compact />
          <form method="dialog" className={styles.dialogActions}>
            <button type="submit" className="button" autoFocus>
              Закрыть
            </button>
            <Link
              to={routes.contact}
              className="button button--outline"
              onClick={closeOverlay}
            >
              Контакты магазинов
            </Link>
          </form>
        </Dialog>
      )}
      {(overlay?.kind === 'remove' || overlay?.kind === 'clear') && (
        <Dialog
          title={
            overlay.kind === 'remove'
              ? 'Убрать из избранного?'
              : 'Очистить избранное?'
          }
          onClose={closeOverlay}
        >
          <p>
            {overlay.kind === 'remove'
              ? `«${overlay.product.name}» исчезнет из списка. При необходимости его можно будет сохранить снова.`
              : 'Все сохранённые цветы и букеты исчезнут из списка.'}
          </p>
          <form method="dialog" className={styles.dialogActions}>
            <button
              type="submit"
              className="button"
              onClick={() => {
                if (overlay.kind === 'remove') {
                  setFavoriteIds((ids) =>
                    ids.filter((id) => id !== overlay.product.id),
                  );
                  setNotice({ message: 'Товар убран из избранного' });
                } else {
                  setFavoriteIds([]);
                  setNotice({ message: 'Избранное очищено' });
                }
              }}
            >
              {overlay.kind === 'remove' ? 'Убрать товар' : 'Очистить список'}
            </button>
            <button type="submit" className="button button--outline" autoFocus>
              Оставить в избранном
            </button>
          </form>
        </Dialog>
      )}
      <div
        role="status"
        data-catalog-notice={notice ? '' : undefined}
        className={notice ? styles.notice : undefined}
      >
        {notice && (
          <>
            <span key={notice.message} data-motion-state>
              {notice.message}
            </span>
            {notice.link && (
              <Link to={routes.favorites} onClick={() => setNotice(undefined)}>
                В избранное ↗
              </Link>
            )}
            <button
              type="button"
              aria-label="Закрыть уведомление"
              onClick={() => setNotice(undefined)}
            >
              ×
            </button>
          </>
        )}
      </div>
    </CatalogContext.Provider>
  );
}
