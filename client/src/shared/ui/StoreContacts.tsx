import { storeCity, storeOpeningHours, stores } from '../config/stores';
import styles from './StoreContacts.module.css';

export function StoreContacts({
  compact = false,
  showMaps = false,
}: {
  compact?: boolean;
  showMaps?: boolean;
}) {
  return (
    <ul
      className={`${styles.list} ${compact ? styles.compact : ''}`}
      aria-label="Контакты магазинов"
      data-motion-stagger={showMaps || undefined}
    >
      {stores.map(
        ({ id, address, phone, mapUrl, mapProvider, mapEmbedUrl }) => (
          <li
            key={id}
            className={styles.store}
            data-map={showMaps || undefined}
            data-reveal={showMaps || undefined}
          >
            <div className={styles.contactDetails}>
              {showMaps && <p className={styles.city}>{storeCity}</p>}
              <p className={styles.address}>{address}</p>
              <p className={styles.hours}>{storeOpeningHours}</p>
            </div>
            {showMaps && (
              <iframe
                className={styles.map}
                src={mapEmbedUrl}
                title={`${mapProvider} — ${storeCity}, ${address}`}
                loading="lazy"
                allowFullScreen
              />
            )}
            <div className={styles.actions}>
              <a
                className={
                  compact ? styles.contactLink : 'button button--outline'
                }
                href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                aria-label={`Позвонить в магазин: ${address}, ${phone}`}
              >
                {phone}
              </a>
              <a
                className={compact ? styles.contactLink : 'button'}
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Открыть на карте: ${address} (${mapProvider}, новая вкладка)`}
              >
                На карте <span aria-hidden="true">↗</span>
              </a>
            </div>
          </li>
        ),
      )}
    </ul>
  );
}
