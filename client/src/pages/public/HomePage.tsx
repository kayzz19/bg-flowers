import { Link } from 'react-router';
import heroImage from '../../assets/catalog-hero.webp';
import heroImageMobile from '../../assets/catalog-hero-mobile.webp';
import { routes } from '../../shared/config/routes';
import styles from './HomePage.module.css';

export function HomePage() {
  return (
    <section className={styles.hero} aria-labelledby="catalog-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.label}>Цветочный магазин с живой душой</p>
          <h1 id="catalog-title">Цветы, которые говорят.</h1>
          <p className={styles.intro}>
            О любви. О благодарности. О том, что вы рядом. Выберите свой цветок
            — мы поможем с остальным.
          </p>
          <Link className="button button--accent" to={routes.about}>
            О магазине <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <picture className={styles.picture}>
          <source
            media="(max-width: 45rem)"
            srcSet={heroImageMobile}
            width="336"
            height="264"
          />
          <img
            src={heroImage}
            width="704"
            height="526"
            fetchPriority="high"
            alt="Композиции из розовых и коралловых цветов в зелёных вазах"
          />
        </picture>
      </div>
    </section>
  );
}
