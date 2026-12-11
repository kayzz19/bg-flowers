import { useId, useState } from 'react';
import { Link } from 'react-router';
import closeIcon from '../../assets/figma/close.svg';
import gingerCat from '../../assets/figma/ginger-cat.jpg';
import mapPin from '../../assets/figma/map-pin.svg';
import interior from '../../assets/figma/shop-interior.jpg';
import tabbyCat from '../../assets/figma/tabby-cat.jpg';
import { useCatalog } from '../../features/catalog/catalogContext';
import { routes } from '../../shared/config/routes';
import { Modal } from '../../shared/ui/Modal';
import styles from './AboutPage.module.css';

const contactsId = 'contacts';
const interiorAlt =
  'Цветочный интерьер с большими окнами и деревянными полками';
const cats = [
  {
    name: 'Полосатый сотрудник',
    photo: tabbyCat,
    alt: 'Полосатый кот у окна цветочного магазина',
    description:
      'Полосатый наблюдатель у окна. Ищет ли дом — уточните у волонтёров.',
  },
  {
    name: 'Рыжий сотрудник',
    photo: gingerCat,
    alt: 'Рыжий кот на деревянном стуле среди цветов',
    description:
      'Рыжий ценитель уютных кресел. Статус и характер уточнит магазин.',
  },
];

function CatsDialog({ onClose }: { onClose: () => void }) {
  const titleId = useId();

  return (
    <Modal
      className={styles.catsDialog}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <form className={styles.closeDialog} method="dialog">
        <button type="submit" aria-label="Закрыть" autoFocus>
          <img src={closeIcon} alt="" />
        </button>
      </form>
      <p className={styles.eyebrow}>Маленькая команда большого сердца</p>
      <h2 id={titleId}>У каждого должен быть дом.</h2>
      <div className={styles.dialogGrid}>
        {cats.map((cat) => (
          <figure key={cat.name}>
            <img className={styles.dialogPhoto} src={cat.photo} alt={cat.alt} />
            <figcaption>
              <h3>{cat.name}</h3>
              <p>{cat.description}</p>
            </figcaption>
          </figure>
        ))}
        <div className={styles.adoption}>
          <h3>Можно ли забрать котика домой?</h3>
          <p>
            Спросите сотрудника, кто сейчас ищет дом. Он поможет связаться с
            волонтёрами. Характер и условия знакомства уточняются индивидуально.
          </p>
        </div>
      </div>
      <a
        className={`button ${styles.catsContact}`}
        href={`#${contactsId}`}
        onClick={(event) => {
          if (
            !event.metaKey &&
            !event.ctrlKey &&
            !event.shiftKey &&
            !event.altKey
          ) {
            event.currentTarget.closest('dialog')?.close();
          }
        }}
      >
        Узнать у магазина <span aria-hidden="true">↗</span>
      </a>
      <p className={styles.note}>
        Фотографии иллюстративные. Информацию о котиках уточняйте у волонтёров.
      </p>
      <p className={styles.adoptionSteps}>
        Знакомство → беседа с волонтёром → согласование переезда.
      </p>
    </Modal>
  );
}

function StoreContacts() {
  const { openContact } = useCatalog();

  return (
    <section
      className={`container ${styles.contacts}`}
      id={contactsId}
      tabIndex={-1}
      aria-labelledby="contacts-title"
    >
      <h2 id="contacts-title">Будем рады встрече</h2>
      <div className={styles.contactGrid}>
        <div className={styles.contactCard}>
          <p className={styles.eyebrow}>Богородские цветы</p>
          <h3>Адрес уточняется</h3>
          <p className={styles.contactIntro}>
            Точный адрес магазина появится здесь
          </p>
          <dl>
            <div>
              <dt>График работы</dt>
              <dd>Уточняется</dd>
            </div>
            <div>
              <dt>
                <span>Телефон</span>
                <span className={styles.desktopOnly}> магазина</span>
              </dt>
              <dd>Номер уточняется</dd>
            </div>
          </dl>
          <button
            type="button"
            className={`button ${styles.call}`}
            onClick={openContact}
          >
            <span className={styles.desktopOnly}>Позвонить в магазин ↗</span>
            <span className={styles.mobileOnly}>Контакты скоро появятся</span>
          </button>
        </div>
        <p className={`${styles.note} ${styles.contactNote}`}>
          Адрес, телефон и график работы опубликуем после подтверждения.
        </p>
        <figure className={styles.mapFigure}>
          <div className={styles.map}>
            <div className={styles.mapShapes} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <p className={styles.mapLabel}>Условная карта · макет</p>
            <div className={styles.mapSpot}>
              <img src={mapPin} alt="" />
              <div>
                <p>Здесь будет ваш магазин</p>
                <p className={styles.note}>После уточнения адреса</p>
              </div>
            </div>
          </div>
          <figcaption className={styles.mapCaption}>
            Маршрут появится после подтверждения адреса.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

export function AboutPage() {
  const [catsOpen, setCatsOpen] = useState(false);

  return (
    <div className={styles.page}>
      <section
        className={`container ${styles.hero}`}
        aria-labelledby="about-title"
      >
        <p className={styles.eyebrow}>Давайте знакомиться</p>
        <h1 id="about-title">
          Ваш цветочный
          <br /> по соседству.
        </h1>
        <p className={styles.heroIntro}>
          Заходите за букетом. Оставайтесь за настроением.
          <br className={styles.desktopOnly} /> Здесь любят живые цветы, тёплые
          разговоры и тех, кто заглядывает просто поздороваться.
        </p>
        <figure className={styles.heroPhoto}>
          <div>
            <img src={interior} alt={interiorAlt} fetchPriority="high" />
            <p>Ваш маленький цветочный мир</p>
          </div>
          <figcaption className={styles.note}>
            Интерьер — визуальная концепция
          </figcaption>
        </figure>
        <a className="button" href={`#${contactsId}`}>
          Как нас найти{' '}
          <span className={styles.desktopOnly} aria-hidden="true">
            ↗
          </span>
          <span className={styles.mobileOnly} aria-hidden="true">
            ↓
          </span>
        </a>
      </section>

      <section className={styles.history} aria-labelledby="history-title">
        <div className={`container ${styles.historyGrid}`}>
          <div>
            <p className={styles.eyebrow}>Наша история</p>
            <h2 id="history-title">
              Не просто магазин.
              <br /> Место, где вам рады.
            </h2>
          </div>
          <div className={styles.story}>
            <p>
              «БОГОРОДСКИЕ ЦВЕТЫ» — цветочный магазин, а этот сайт — ещё один
              способ быть к вам ближе.
            </p>
            <p>
              Мы верим, что для цветов не нужен особый повод. Важнее — человек,
              которому они достанутся, и чувство, которое хочется передать.
              Поможем выбрать один стебель или целую охапку, расскажем об уходе
              и соберём ваше настроение в букет.
            </p>
            <p>Цветы — наш язык заботы.</p>
          </div>
        </div>
      </section>

      <section
        className={`container ${styles.care}`}
        aria-labelledby="care-title"
      >
        <h2 id="care-title">Всё начинается с внимания</h2>
        <div className={styles.principles}>
          <article>
            <h3>Свежесть и уход</h3>
            <p>
              Расскажем, как ухаживать за цветами и дольше сохранить их красоту.
            </p>
          </article>
          <article>
            <h3>Букет под ваш повод</h3>
            <p>
              Поможем выбрать сочетание и согласуем сезонные замены до сборки.
            </p>
          </article>
          <article>
            <h3>Живое общение</h3>
            <p>Наличие, состав и удобный способ получения уточняем лично.</p>
          </article>
        </div>
        <div className={styles.interior}>
          <img src={interior} alt={interiorAlt} loading="lazy" />
          <div>
            <h3>
              Место для цветов
              <br /> и тёплых разговоров
            </h3>
            <p>
              Заходите за одним стеблем или целой охапкой. Вместе найдём
              оттенок, настроение и слова, которые хочется передать.
            </p>
            <p className={styles.note}>Интерьер — визуальная концепция.</p>
          </div>
        </div>
      </section>

      <StoreContacts />

      <section
        className={`container ${styles.delivery}`}
        aria-labelledby="delivery-title"
      >
        <h2 id="delivery-title">От наших рук — к вашим</h2>
        <div className={styles.deliveryGrid}>
          <article>
            <span className={styles.desktopOnly} aria-hidden="true">
              01
            </span>
            <div>
              <h3>Бережная доставка</h3>
              <ol>
                <li>Сообщите адрес и желаемое время.</li>
                <li>Уточните возможность и стоимость доставки.</li>
                <li>Согласуйте состав и способ оплаты.</li>
              </ol>
              <p>Условия и зона доставки уточняются у магазина.</p>
            </div>
          </article>
          <article>
            <span className={styles.desktopOnly} aria-hidden="true">
              02
            </span>
            <div>
              <h3>Забрать по пути</h3>
              <ol>
                <li>Уточните наличие перед визитом.</li>
                <li>Согласуйте состав и время готовности.</li>
                <li>Заберите букет в магазине.</li>
              </ol>
              <p>Адрес и график опубликуем после проверки.</p>
            </div>
          </article>
        </div>
        <p>
          Замены цветов — только после согласования. Онлайн-оплаты на сайте нет.
        </p>
        <nav
          className={styles.usefulLinks}
          aria-label="Полезная информация о магазине"
        >
          <Link to={routes.deliveryPayment}>Доставка и оплата</Link>
          <Link to={routes.reviews}>Отзывы</Link>
          <Link to={routes.faq}>Частые вопросы</Link>
          <Link to={routes.contact}>Обратная связь</Link>
        </nav>
      </section>

      <section className={styles.cats} aria-labelledby="cats-title">
        <div className={`container ${styles.catsGrid}`}>
          <p className={styles.eyebrow}>Ещё немного тепла</p>
          <h2 id="cats-title">
            Наши пушистые
            <br /> сотрудники
          </h2>
          <figure>
            {cats.map((cat) => (
              <img
                key={cat.name}
                src={cat.photo}
                alt={cat.alt}
                loading="lazy"
              />
            ))}
            <figcaption className={styles.note}>
              Под заботой волонтёров · иллюстрации
            </figcaption>
          </figure>
          <p className={styles.catsIntro}>
            О котиках заботятся волонтёры. Некоторые ищут дом — спросите, кто
            готов к знакомству.
          </p>
          <button
            type="button"
            className="button"
            aria-haspopup="dialog"
            onClick={() => setCatsOpen(true)}
          >
            Познакомиться с котиками <span aria-hidden="true">↗</span>
          </button>
        </div>
      </section>
      {catsOpen && <CatsDialog onClose={() => setCatsOpen(false)} />}
    </div>
  );
}
