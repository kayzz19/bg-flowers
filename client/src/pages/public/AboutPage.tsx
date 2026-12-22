import { CatalogImage } from '../../shared/ui/CatalogImage';
import {
  isLocalMode,
  isStaticDemo as isDemo,
} from '../../shared/config/dataMode';
import { subscribeToLocalData } from '../../shared/local/changes';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import closeIcon from '../../assets/figma/close.svg';
import interior from '../../assets/figma/shop-interior.jpg';
import { adoptionLabels, type Pet } from '../../entities/pets/model';
import { petApi } from '../../entities/pets/api';
import { PetDetails } from '../../entities/pets/ui/PetDetails';
import { demoPetApi } from '../../mocks/pets';
import { routes } from '../../shared/config/routes';
import { Modal } from '../../shared/ui/Modal';
import { StoreContacts } from '../../shared/ui/StoreContacts';
import styles from './AboutPage.module.css';
import { StorePhotoCarousel } from './StorePhotoCarousel';

const contactsId = 'contacts';
const interiorAlt =
  'Цветочный интерьер с большими окнами и деревянными полками';

function CatsDialog({ cats, onClose }: { cats: Pet[]; onClose: () => void }) {
  const titleId = useId();
  const [selectedId, setSelectedId] = useState<string>();
  const selected = cats.find((item) => item.id === selectedId);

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
      <h2 id={titleId}>
        {selected ? selected.name : 'У каждого должен быть дом.'}
      </h2>
      {selected ? (
        <div className={styles.petDetails}>
          <button
            type="button"
            className="button button--outline"
            onClick={() => setSelectedId(undefined)}
          >
            К списку котиков
          </button>
          <PetDetails key={selected.id} pet={selected} />
        </div>
      ) : (
        <div className={styles.dialogGrid}>
          {cats.map((cat) => (
            <figure key={cat.id}>
              {cat.images[0] && (
                <CatalogImage
                  className={styles.dialogPhoto}
                  src={cat.images[0].url}
                  alt={cat.images[0].alt}
                />
              )}
              <figcaption>
                <h3>{cat.name}</h3>
                <p>{cat.description}</p>
                {!isDemo && !cat.isIllustrative && (
                  <p>{adoptionLabels[cat.adoptionStatus]}</p>
                )}
                <button
                  type="button"
                  className="button button--outline"
                  onClick={() => setSelectedId(cat.id)}
                >
                  Познакомиться
                </button>
              </figcaption>
            </figure>
          ))}
          <div className={styles.adoption}>
            <h3>Можно ли забрать котика домой?</h3>
            <p>
              Спросите сотрудника, кто сейчас ищет дом. Он поможет связаться с
              волонтёрами. Характер и условия знакомства уточняются
              индивидуально.
            </p>
          </div>
        </div>
      )}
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
      {(isDemo || cats.some((cat) => cat.isIllustrative)) && (
        <p className={styles.note}>
          Примерные карточки содержат иллюстрации. Информацию о котиках
          уточняйте у волонтёров.
        </p>
      )}
      <p className={styles.adoptionSteps}>
        Знакомство → беседа с волонтёром → согласование переезда.
      </p>
    </Modal>
  );
}

export function AboutPage() {
  const [catsOpen, setCatsOpen] = useState(false);
  const [cats, setCats] = useState<Pet[]>([]);

  useEffect(() => {
    const api = isDemo ? demoPetApi : petApi;
    let request: AbortController | undefined;
    function load() {
      request?.abort();
      request = new AbortController();
      const { signal } = request;
      void api
        .list(signal)
        .then((pets) => {
          if (!signal.aborted) {
            setCats(pets);
            if (!pets.length) setCatsOpen(false);
          }
        })
        .catch(() => undefined);
    }
    load();
    const unsubscribe = isLocalMode ? subscribeToLocalData(load) : undefined;
    if (!isLocalMode) window.addEventListener('focus', load);
    return () => {
      request?.abort();
      unsubscribe?.();
      window.removeEventListener('focus', load);
    };
  }, []);

  return (
    <div className={styles.page}>
      <section
        className={`container ${styles.hero}`}
        aria-labelledby="about-title"
      >
        <p className={styles.eyebrow}>Давайте знакомиться</p>
        <h1 id="about-title" data-motion-hero>
          Ваш цветочный
          <br /> по соседству.
        </h1>
        <p className={styles.heroIntro} data-motion-hero data-motion-index="1">
          Заходите за букетом. Оставайтесь за настроением.
          <br className={styles.desktopOnly} /> Здесь любят живые цветы, тёплые
          разговоры и тех, кто заглядывает просто поздороваться.
        </p>
        <figure className={styles.heroPhoto} data-motion-hero="image">
          <StorePhotoCarousel />
          <figcaption className={styles.note}>
            Иллюстративные изображения интерьеров
          </figcaption>
        </figure>
        <a
          className="button"
          href={`#${contactsId}`}
          data-motion-hero
          data-motion-index="2"
        >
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
            <h2 id="history-title" data-reveal>
              Не просто магазин.
              <br /> Место, где вам рады.
            </h2>
          </div>
          <div className={styles.story} data-reveal data-motion-index="1">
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
        <h2 id="care-title" data-reveal>
          Всё начинается с внимания
        </h2>
        <div className={styles.principles} data-motion-stagger>
          <article data-reveal>
            <h3>Свежесть и уход</h3>
            <p>
              Расскажем, как ухаживать за цветами и дольше сохранить их красоту.
            </p>
          </article>
          <article data-reveal>
            <h3>Букет под ваш повод</h3>
            <p>
              Поможем выбрать сочетание и согласуем сезонные замены до сборки.
            </p>
          </article>
          <article data-reveal>
            <h3>Живое общение</h3>
            <p>Наличие, состав и удобный способ получения уточняем лично.</p>
          </article>
        </div>
        <div className={styles.interior} data-reveal data-motion-index="1">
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

      <section
        className={`container ${styles.contacts}`}
        id={contactsId}
        tabIndex={-1}
        aria-labelledby="contacts-title"
      >
        <h2 id="contacts-title" data-reveal>
          Будем рады встрече
        </h2>
        <StoreContacts showMaps />
      </section>

      <section
        className={`container ${styles.delivery}`}
        aria-labelledby="delivery-title"
      >
        <h2 id="delivery-title" data-reveal>
          От наших рук — к вашим
        </h2>
        <div className={styles.deliveryGrid} data-motion-stagger>
          <article data-reveal>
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
          <article data-reveal>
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
              <p>
                <a href={`#${contactsId}`}>Адреса и часы работы магазинов</a>
              </p>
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

      {cats.length > 0 && (
        <section className={styles.cats} aria-labelledby="cats-title">
          <div className={`container ${styles.catsGrid}`}>
            <p className={styles.eyebrow}>Ещё немного тепла</p>
            <h2 id="cats-title" data-reveal>
              Наши пушистые
              <br /> сотрудники
            </h2>
            <figure data-reveal="image">
              {cats
                .slice(0, 2)
                .map(
                  (cat) =>
                    cat.images[0] && (
                      <CatalogImage
                        key={cat.id}
                        src={cat.images[0].url}
                        alt={cat.images[0].alt}
                        loading="lazy"
                      />
                    ),
                )}
              {(isDemo || cats.some((cat) => cat.isIllustrative)) && (
                <figcaption className={styles.note}>
                  Под заботой волонтёров · иллюстрации
                </figcaption>
              )}
            </figure>
            <p className={styles.catsIntro} data-reveal data-motion-index="1">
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
      )}
      {catsOpen && (
        <CatsDialog cats={cats} onClose={() => setCatsOpen(false)} />
      )}
    </div>
  );
}
