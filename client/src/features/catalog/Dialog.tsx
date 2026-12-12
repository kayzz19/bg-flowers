import { useId, type ReactNode } from 'react';
import closeIcon from '../../assets/figma/close.svg';
import { Modal } from '../../shared/ui/Modal';
import styles from './Catalog.module.css';

export function Dialog({
  title,
  onClose,
  children,
  product = false,
  closeButton = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  product?: boolean;
  closeButton?: boolean;
}) {
  const titleId = useId();

  return (
    <Modal
      className={product ? styles.productDialog : styles.dialog}
      aria-label={product ? title : undefined}
      aria-labelledby={product ? undefined : titleId}
      onClose={onClose}
    >
      {closeButton && (
        <form method="dialog" className={styles.closeDialog}>
          <button type="submit" aria-label="Закрыть" autoFocus>
            <img src={closeIcon} alt="" />
          </button>
        </form>
      )}
      {!product && (
        <>
          <p className={styles.eyebrow}>Богородские цветы</p>
          <h2 id={titleId}>{title}</h2>
        </>
      )}
      {children}
    </Modal>
  );
}
