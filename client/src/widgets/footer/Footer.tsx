import { Link } from 'react-router';
import { routes } from '../../shared/config/routes';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div>
          <p className={styles.brand}>
            Богородские
            <br />
            цветы
          </p>
          <p>Рядом с вами. По важным поводам и просто так.</p>
        </div>
        <nav className={styles.links} aria-label="Навигация в подвале">
          <p className={styles.label}>Выбирайте сердцем</p>
          <ul>
            <li>
              <Link to={routes.catalog}>Каталог цветов</Link>
            </li>
            <li>
              <Link to={routes.bouquets}>Букеты и композиции</Link>
            </li>
            <li>
              <Link to={routes.about}>О магазине и контакты</Link>
            </li>
          </ul>
        </nav>
        <div className={styles.contacts}>
          <p className={styles.label}>Давайте на связи</p>
          <Link to={routes.contact}>
            Телефон · уточняется
            <br />
            Адрес и часы · уточняются
          </Link>
        </div>
        <p className={styles.legal}>
          Реквизиты и политика конфиденциальности готовятся
        </p>
        <p className={styles.copyright}>© Богородские цветы</p>
      </div>
    </footer>
  );
}
