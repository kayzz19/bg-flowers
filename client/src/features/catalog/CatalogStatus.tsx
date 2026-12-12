import { useCatalog } from './catalogContext';
import styles from './Catalog.module.css';

export function CatalogStatus() {
  const { state, retry } = useCatalog();
  if (state.status === 'loading')
    return (
      <p role="status" data-motion-state>
        Загружаем ассортимент…
      </p>
    );
  if (state.status === 'error') {
    return (
      <div className={styles.empty} data-motion-state>
        <h3>Не удалось загрузить ассортимент</h3>
        <button className="button" type="button" onClick={retry}>
          Повторить
        </button>
      </div>
    );
  }
  return null;
}
