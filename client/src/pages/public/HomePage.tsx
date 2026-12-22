import { CatalogImage } from '../../shared/ui/CatalogImage';
import { Link } from 'react-router';
import heroImage from '../../assets/figma/hero.jpg';
import { priceFormat } from '../../entities/catalog/filterProducts';
import { useCatalog } from '../../features/catalog/catalogContext';
import { usePromotions } from '../../entities/catalog/usePromotions';
import { PromotionCard } from '../../features/catalog/PromotionCard';
import { FlowerCatalog } from '../../features/catalog/FlowerCatalog';
import { routes } from '../../shared/config/routes';
import styles from './HomePage.module.css';

const heroAlt = 'Композиции из розовых и коралловых цветов в зелёных вазах';
const selection = [
  { id: 'columbus', caption: 'Когда хочется весны' },
  { id: 'hanoi', caption: 'Нежность в каждом лепестке' },
  { id: 'pink-mondial', caption: 'Классика с новым чувством' },
];

function WeeklyFlowers() {
  const { state, openProduct } = useCatalog();
  if (state.status !== 'ready') return null;
  const featured = selection.flatMap(({ id, caption }) => {
    const product = state.products.find((candidate) => candidate.id === id);
    return product ? [{ product, caption }] : [];
  });
  if (!featured.length) return null;

  return (
    <section className={styles.weekly} aria-labelledby="weekly-title">
      <div className={`container ${styles.weeklyInner}`}>
        <p className={styles.label}>Сейчас особенно хороши</p>
        <div className={styles.weeklyHeading} data-reveal>
          <h2 id="weekly-title">Цветы недели</h2>
          <p>Маленькая подборка большого настроения</p>
        </div>
        <div className={styles.weeklyGrid} data-motion-stagger>
          {featured.map(({ product, caption }) => (
            <button
              type="button"
              className={styles.weeklyCard}
              data-reveal
              key={product.id}
              onClick={() => openProduct(product)}
            >
              {product.images[0] && (
                <CatalogImage
                  src={product.images[0].url}
                  alt={product.images[0].alt}
                  loading="lazy"
                />
              )}
              <span className={styles.weeklyTitle}>
                {product.name}
                <span>
                  {priceFormat.format(product.price)}{' '}
                  <span className={styles.weeklyUnit}>/ ст.</span>
                </span>
              </span>
              <span className={styles.weeklyCaption}>{caption}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Promotions() {
  const { state, openProduct } = useCatalog();
  const promotions = usePromotions();
  if (!promotions.length) return null;

  return (
    <section
      className={`container ${styles.promotions}`}
      aria-labelledby="promotions-title"
    >
      <h2 id="promotions-title">Акции и предложения</h2>
      <div className={styles.promotionGrid}>
        {promotions.map((promotion) => (
          <PromotionCard
            key={promotion.id}
            promotion={promotion}
            products={state.status === 'ready' ? state.products : []}
            onProduct={openProduct}
          />
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="catalog-title">
        <div className={styles.inner}>
          <div className={styles.copy}>
            <p className={styles.label} data-motion-hero>
              Цветочный магазин с живой душой
            </p>
            <h1 id="catalog-title" data-motion-hero>
              Цветы,
              <br className={styles.desktopBreak} /> которые
              <br /> говорят.
            </h1>
            <p className={styles.intro} data-motion-hero data-motion-index="1">
              О любви. О благодарности. О том, что вы рядом.{' '}
              <br className={styles.desktopBreak} />
              Выберите свой цветок — мы поможем с остальным.
            </p>
            <div
              className={styles.heroActions}
              data-motion-hero
              data-motion-index="2"
            >
              <a className="button button--accent" href="#flower-catalog">
                Выбрать цветы{' '}
                <span aria-hidden="true" className={styles.desktopArrow}>
                  ↗
                </span>
                <span aria-hidden="true" className={styles.mobileArrow}>
                  ↓
                </span>
              </a>
              <span className={styles.heroHint}>
                По одному стеблю — в вашу историю
              </span>
            </div>
          </div>
          <figure className={styles.picture} data-motion-hero="image">
            <img
              src={heroImage}
              width="1024"
              height="1024"
              fetchPriority="high"
              alt={heroAlt}
            />
            <figcaption className={styles.label}>
              Сезон маленьких радостей
            </figcaption>
          </figure>
        </div>
      </section>
      <section
        className={styles.benefits}
        data-reveal
        aria-label="Преимущества магазина"
      >
        <ol className={`container ${styles.benefitList}`}>
          <li>
            <span>01</span> Свежесть — наш главный принцип
          </li>
          <li>
            <span>02</span> Соберём под ваше настроение
          </li>
          <li>
            <span>03</span> Подскажем, как продлить красоту
          </li>
        </ol>
        <p className={`container ${styles.shortBenefits}`}>
          Свежесть · Забота · Ваше настроение
        </p>
      </section>
      <Promotions />
      <FlowerCatalog />
      <WeeklyFlowers />
      <section className={styles.florist} aria-labelledby="florist-title">
        <div className={`container ${styles.floristInner}`}>
          <img
            src={heroImage}
            alt={heroAlt}
            loading="lazy"
            data-reveal="image"
          />
          <div className={styles.floristCopy} data-reveal data-motion-index="1">
            <p className={styles.label}>Выбор флориста</p>
            <h2 id="florist-title">
              У красоты нет
              <br /> строгих правил.
            </h2>
            <p>
              Ранункулюсы, немного роз и свободная линия зелени. Сочетание,
              которое хочется разглядывать.
            </p>
            <Link to={routes.bouquets} className="button">
              Вдохновиться букетами ↗
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
