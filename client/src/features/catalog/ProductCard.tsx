import { CatalogImage } from '../../shared/ui/CatalogImage';
import favoriteIcon from '../../assets/figma/favorite.svg';
import { priceFormat } from '../../entities/catalog/filterProducts';
import type { Product } from '../../entities/catalog/model';
import { useCatalog } from './catalogContext';
import styles from './Catalog.module.css';

export function ProductCard({
  product,
  compact = false,
  bouquet = false,
}: {
  product: Product;
  compact?: boolean;
  bouquet?: boolean;
}) {
  const { openProduct, favoriteIds, toggleFavorite, isDemo } = useCatalog();
  const favorite = favoriteIds.includes(product.id);
  const photo = product.images[0];
  const flower = product.kind === 'flower' ? product : undefined;
  const care = flower?.careRecommendations?.slice(0, 2);

  return (
    <article
      className={styles.card}
      data-product-id={product.id}
      data-reveal
      data-layout={bouquet ? 'bouquet' : compact ? 'compact' : 'flower'}
    >
      <div className={styles.cardMedia}>
        <button
          type="button"
          className={styles.photoButton}
          aria-label={`Подробнее: ${product.name}`}
          onClick={() => openProduct(product)}
          tabIndex={-1}
        >
          {photo && (
            <CatalogImage
              className={styles.cardImage}
              src={photo.url}
              alt={photo.alt}
              loading="lazy"
            />
          )}
        </button>
        <button
          type="button"
          className={styles.favorite}
          aria-label={`${favorite ? 'Убрать из избранного' : 'В избранное'}: ${product.name}`}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(product)}
        >
          <img src={favoriteIcon} alt="" />
        </button>
      </div>
      {!bouquet && (compact || product.tags[0]) && (
        <p className={styles.cardTag}>
          {compact
            ? flower
              ? 'Цветы поштучно'
              : product.tags[0]
            : product.tags[0]}
        </p>
      )}
      <h3>{product.name}</h3>
      <p className={styles.price}>
        {priceFormat.format(product.price)}
        {flower && <span>/ стебель</span>}
        {product.isIllustrative && <span>пример</span>}
      </p>
      {(product.status === 'unavailable' ||
        (!isDemo &&
          !product.isIllustrative &&
          product.status === 'available')) && (
        <p className={styles.stock}>
          {product.status === 'unavailable' ? 'Сейчас недоступен' : 'В наличии'}
        </p>
      )}
      {bouquet && product.kind === 'bouquet' && (
        <div className={styles.bouquetDescription}>
          <p>{product.description}</p>
          <p>{product.composition.join(' · ')}</p>
        </div>
      )}
      {flower && !compact && (
        <div className={styles.care}>
          {flower.vaseLifeDays && (
            <p>Стойкость до {flower.vaseLifeDays} дней*</p>
          )}
          {care && (
            <p>
              {care[0]}
              {care[1] && (
                <>
                  <br />
                  {care[1]}
                </>
              )}
            </p>
          )}
        </div>
      )}
      <button
        type="button"
        className={
          bouquet
            ? `button button--accent ${styles.bouquetDetails}`
            : compact
              ? `button button--outline ${styles.compactDetails}`
              : styles.details
        }
        aria-label={`Подробнее: ${product.name}`}
        onClick={() => openProduct(product)}
      >
        <span>
          {bouquet
            ? 'Подробнее и наличие'
            : compact
              ? 'Подробнее о товаре'
              : 'Подробнее'}
        </span>{' '}
        <span aria-hidden="true">↗</span>
      </button>
    </article>
  );
}
