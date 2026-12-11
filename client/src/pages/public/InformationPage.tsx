import { Link } from 'react-router';
import { routes } from '../../shared/config/routes';
import styles from './InformationPage.module.css';

const sections = {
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
