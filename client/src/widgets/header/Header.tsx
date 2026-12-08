import { useId, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { routes } from '../../shared/config/routes';
import { Icon } from '../../shared/ui/Icon';
import styles from './Header.module.css';

export function Header() {
  const menuId = useId();
  const dialogTitleId = useId();
  const dialogDescriptionId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const contactDialog = useRef<HTMLDialogElement>(null);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header>
      <div className={styles.banner}>
        <div className={`container ${styles.bannerInner}`}>
          <span>Цветы для больших чувств и маленьких поводов</span>
          <Link to={routes.deliveryPayment}>Доставка и оплата</Link>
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
        <button
          className={`button button--outline ${styles.menuButton}`}
          type="button"
          ref={menuButton}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          Меню
        </button>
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
        <div id={menuId} className={styles.actions} data-open={menuOpen}>
          <NavLink
            to={routes.search}
            className={styles.actionLink}
            aria-label="Поиск"
            onClick={closeMenu}
          >
            <Icon name="search" />
            <span className={styles.mobileLabel}>Поиск</span>
          </NavLink>
          <NavLink
            to={routes.favorites}
            className={styles.actionLink}
            aria-label="Избранное"
            onClick={closeMenu}
          >
            <Icon name="heart" />
            <span className={styles.mobileLabel}>Избранное</span>
          </NavLink>
          <button
            className={`button ${styles.callButton}`}
            type="button"
            onClick={() => contactDialog.current?.showModal()}
          >
            <Icon name="phone" />
            Позвонить в магазин
          </button>
        </div>
      </div>
      <dialog
        className={styles.dialog}
        ref={contactDialog}
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescriptionId}
      >
        <h2 id={dialogTitleId}>Скоро будем на связи.</h2>
        <p id={dialogDescriptionId}>
          Телефон, адрес и часы работы магазина уточняются.
        </p>
        <form method="dialog" className={styles.dialogActions}>
          <button className="button" type="submit" autoFocus>
            Понятно
          </button>
          <Link
            className="button button--outline"
            to={routes.about}
            onClick={() => {
              contactDialog.current?.close();
              closeMenu();
            }}
          >
            О магазине
          </Link>
        </form>
      </dialog>
    </header>
  );
}
