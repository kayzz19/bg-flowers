import { Link } from 'react-router';
import { routes } from '../../shared/config/routes';
import { storeOpeningHours } from '../../shared/config/stores';
import { StoreContacts } from '../../shared/ui/StoreContacts';
import styles from './InformationPage.module.css';

const titles = {
  deliveryPayment: 'Доставка и оплата',
  reviews: 'Отзывы',
  faq: 'Частые вопросы',
  contact: 'Обратная связь',
};

export function InformationPage({ section }: { section: keyof typeof titles }) {
  return (
    <section className={`container ${styles.page}`}>
      <h1 data-motion-hero>{titles[section]}</h1>
      {section === 'contact' && (
        <>
          <p>Выберите магазин, чтобы связаться с флористом.</p>
          <StoreContacts showMaps />
        </>
      )}
      {section === 'deliveryPayment' && (
        <>
          <p>
            Уточните возможность доставки, её стоимость и доступные способы
            оплаты по телефону выбранного магазина.
          </p>
          <StoreContacts />
        </>
      )}
      {section === 'reviews' && <p>Раздел отзывов готовится к открытию.</p>}
      {section === 'faq' && (
        <div className={styles.questions}>
          <details>
            <summary>Где находятся магазины?</summary>
            <StoreContacts compact />
          </details>
          <details>
            <summary>Когда работают магазины?</summary>
            <p>
              Оба магазина работают{' '}
              {storeOpeningHours.toLocaleLowerCase('ru-RU')}.
            </p>
          </details>
          <details>
            <summary>Как уточнить наличие цветов или букетов?</summary>
            <p>
              Позвоните флористу в{' '}
              <Link to={routes.contact}>выбранный магазин</Link>.
            </p>
          </details>
        </div>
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
