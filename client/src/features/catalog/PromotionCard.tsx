import { CatalogImage } from '../../shared/ui/CatalogImage';
import type { Product, Promotion } from '../../entities/catalog/model';
import styles from './Catalog.module.css';

const endFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Moscow',
});

export function PromotionCard({
  promotion,
  products = [],
  onProduct,
}: {
  promotion: Promotion;
  products?: Product[];
  onProduct?: (product: Product) => void;
}) {
  const related = promotion.productIds.flatMap((id) => {
    const product = products.find(
      (entry) => entry.id === id && entry.status !== 'hidden',
    );
    return product ? [product] : [];
  });
  return (
    <article className={styles.promotionCard}>
      {promotion.image && (
        <CatalogImage
          src={promotion.image.url}
          alt={promotion.image.alt}
          loading="lazy"
        />
      )}
      <div>
        <h3>{promotion.title}</h3>
        <p>{promotion.description}</p>
        {promotion.endsAt && (
          <p className={styles.finePrint}>
            До {endFormatter.format(new Date(promotion.endsAt))} мск
          </p>
        )}
        {related.length > 0 && (
          <ul>
            {related.map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  className="button button--outline"
                  disabled={!onProduct}
                  onClick={() => onProduct?.(product)}
                >
                  {product.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
