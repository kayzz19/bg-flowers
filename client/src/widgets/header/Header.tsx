import { useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { routes } from '../../shared/config/routes';
import heartIcon from '../../assets/figma/heart.svg';
import phoneIcon from '../../assets/figma/phone.svg';
import { useCatalog } from '../../features/catalog/catalogContext';
import styles from './Header.module.css';
import { HeaderSearch } from './HeaderSearch';

export function Header() {
  const menuId = useId();
  const { key: locationKey } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { openContact } = useCatalog();
  const closeMenu = () => setMenuOpen(false);

  return (
    <header>
      <div className={styles.banner}>
        <div className={`container ${styles.bannerInner}`}>
          <span>Цветы для больших чувств и маленьких поводов</span>
          <span>
            <Link to={routes.deliveryPayment}>Доставка и оплата</Link> · Забота
            в каждом букете
          </span>
        </div>
      </div>
      <div
        className={`container ${styles.headerInner}`}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            closeMenu();
            menuButton.current?.focus();
          }
        }}
      >
        <Link className={styles.brand} to={routes.catalog} onClick={closeMenu}>
          Богородские <span>цветы</span>
        </Link>
        <nav className={styles.primary} aria-label="Основная навигация">
          <NavLink to={routes.catalog} end onClick={closeMenu}>
            <span className={styles.desktopLabel}>Каталог</span>
            <span className={styles.mobileLabel}>Цветы</span>
          </NavLink>
          <NavLink to={routes.bouquets} onClick={closeMenu}>
            Букеты
          </NavLink>
          <NavLink to={routes.about} onClick={closeMenu}>
            О магазине
          </NavLink>
        </nav>
        <div className={styles.tools}>
          <HeaderSearch key={locationKey} onOpen={closeMenu} />
          <button
            className={`button button--outline ${styles.menuButton}`}
            type="button"
            ref={menuButton}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className={styles.menuIcon} aria-hidden="true" />
            Меню
          </button>
          <div id={menuId} className={styles.actions} data-open={menuOpen}>
            <NavLink
              to={routes.favorites}
              className={styles.actionLink}
              aria-label="Избранное"
              onClick={closeMenu}
            >
              <img src={heartIcon} alt="" />
              <span className={styles.mobileLabel}>Избранное</span>
            </NavLink>
            <button
              className={`button ${styles.callButton}`}
              type="button"
              onClick={openContact}
            >
              <img src={phoneIcon} alt="" />
              Позвонить в магазин
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
