import { Link } from 'react-router';
import { routes } from '../../shared/config/routes';
import styles from './InformationPage.module.css';

const sections = {
  bouquets: {
    title: 'Букеты и композиции',
    text: 'Витрина готовых букетов готовится к открытию.',
  },
  about: {
    title: 'Ваш цветочный по соседству.',
    text: 'БОГОРОДСКИЕ ЦВЕТЫ — цветочный магазин. Адрес, телефон и часы работы уточняются.',
  },
  search: {
    title: 'Поиск',
    text: 'Поиск по цветам и букетам появится вместе с каталогом.',
  },
  favorites: {
    title: 'Избранное',
    text: 'Сохранять любимые цветы и букеты можно будет после открытия каталога.',
  },
  deliveryPayment: {
    title: 'Доставка и оплата',
    text: 'Условия доставки и способы оплаты уточняются.',
  },
  reviews: { title: 'Отзывы', text: 'Раздел отзывов готовится к открытию.' },
  faq: {
    title: 'Частые вопросы',
    text: 'Ответы на частые вопросы готовятся к публикации.',
  },
  contact: {
    title: 'Обратная связь',
    text: 'Телефон, адрес и часы работы магазина уточняются.',
  },
};

export function InformationPage({
  section,
}: {
  section: keyof typeof sections;
}) {
  const { title, text } = sections[section];

  return (
    <section className={`container ${styles.page}`}>
      <h1>{title}</h1>
      <p>{text}</p>
      {section === 'about' && (
        <ul className={styles.links}>
          <li>
            <Link to={routes.deliveryPayment}>Доставка и оплата</Link>
          </li>
          <li>
            <Link to={routes.reviews}>Отзывы</Link>
          </li>
          <li>
            <Link to={routes.faq}>Частые вопросы</Link>
          </li>
          <li>
            <Link to={routes.contact}>Обратная связь</Link>
          </li>
        </ul>
      )}
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className={`container ${styles.page}`}>
      <h1>Страница не найдена</h1>
      <Link to={routes.catalog} className="button">
        На главную
      </Link>
    </section>
  );
}
