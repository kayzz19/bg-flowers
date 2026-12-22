import { CatalogImage } from '../../shared/ui/CatalogImage';
import { useState } from 'react';
import { priceFormat } from '../../entities/catalog/filterProducts';
import type { Product } from '../../entities/catalog/model';
import { Dialog } from './Dialog';
import { ShareProduct } from './ShareProduct';
import styles from './Catalog.module.css';

export function ProductDetails({
  product,
  isDemo,
  onClose,
  onContact,
}: {
  product: Product;
  isDemo: boolean;
  onClose: () => void;
  onContact?: () => void;
}) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const photo = product.images[photoIndex] ?? product.images[0];
  const flower = product.kind === 'flower' ? product : undefined;
  const care = flower?.careRecommendations ?? [];
  const hasDemoSummary = isDemo && care.length > 2;
  const aboutCare = hasDemoSummary ? care.slice(2) : care;
  const colors = isDemo ? product.colors.slice(0, 1) : product.colors;

  return (
    <Dialog title={product.name} onClose={onClose} product closeButton>
      <div className={styles.detailLayout}>
        {photo &&
          (product.images.length === 1 ? (
            <CatalogImage
              className={styles.detailImage}
              src={photo.url}
              alt={photo.alt}
            />
          ) : (
            <div className={styles.detailGallery}>
              <CatalogImage
                className={styles.detailImage}
                src={photo.url}
                alt={photo.alt}
              />
              <div className={styles.detailGalleryControls}>
                <button
                  type="button"
                  className="button button--outline"
                  aria-label="Предыдущая фотография"
                  onClick={() =>
                    setPhotoIndex(
                      (index) =>
                        (index + product.images.length - 1) %
                        product.images.length,
                    )
                  }
                >
                  ←
                </button>
                <span role="status">
                  {photoIndex + 1} / {product.images.length}
                </span>
                <button
                  type="button"
                  className="button button--outline"
                  aria-label="Следующая фотография"
                  onClick={() =>
                    setPhotoIndex(
                      (index) => (index + 1) % product.images.length,
                    )
                  }
                >
                  →
                </button>
              </div>
            </div>
          ))}
        <div className={styles.detailCopy}>
          <p className={styles.eyebrow}>
            {flower ? 'Каталог / Цветы поштучно' : 'Букеты и композиции'}
          </p>
          <h2>{product.name}</h2>
          <p className={styles.detailPrice}>
            {priceFormat.format(product.price)}{' '}
            {flower && <span>за стебель</span>}
          </p>
          <p>{product.description}</p>
          {product.status === 'unavailable' && <p>Сейчас недоступен</p>}
          {flower && (
            <dl className={styles.attributes}>
              {colors.length > 0 && (
                <div>
                  <dt>Цвет</dt>
                  <dd>{colors.join(' / ')}</dd>
                </div>
              )}
              {flower.seasons.length > 0 && (
                <div>
                  <dt>Сезонность</dt>
                  <dd>{flower.seasons.join(' / ')}</dd>
                </div>
              )}
            </dl>
          )}
          {flower && (care.length > 0 || flower.vaseLifeDays) && (
            <div className={styles.careNote}>
              <p>
                {flower.vaseLifeDays &&
                  `Стойкость до ${flower.vaseLifeDays} дней*`}
                {hasDemoSummary && ` · ${care[0]?.split(' · ')[0]}`}
              </p>
              {aboutCare.map((item, index) => (
                <p key={index}>{item}</p>
              ))}
            </div>
          )}
          {product.kind === 'bouquet' && product.composition.length > 0 && (
            <div className={styles.careNote}>
              <p className={styles.eyebrow}>Состав букета</p>
              <ul>
                {product.composition.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {onContact && (
            <>
              <button
                className="button button--accent"
                type="button"
                onClick={onContact}
              >
                Уточнить наличие у флориста <span aria-hidden="true">↗</span>
              </button>
              <ShareProduct product={product} />
            </>
          )}
          {(flower || isDemo) && (
            <p className={styles.finePrint}>
              {flower && '* При правильном уходе. '}
              {isDemo && 'Цена — пример для макета.'}
            </p>
          )}
        </div>
      </div>
    </Dialog>
  );
}
