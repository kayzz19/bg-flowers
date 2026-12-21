import { useState } from 'react';
import { useHref } from 'react-router';
import type { Product } from '../../entities/catalog/model';
import styles from './Catalog.module.css';
import { productLink } from './productLink';

export function ShareProduct({ product }: { product: Product }) {
  const href = useHref(productLink(product));
  const [result, setResult] = useState<'copied' | 'manual'>();
  const [sharing, setSharing] = useState(false);
  const url = new URL(href, window.location.href).href;

  async function share() {
    if (sharing) return;

    setSharing(true);
    setResult(undefined);
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: product.name, url });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError')
            return;
        }
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setResult('copied');
      } else {
        setResult('manual');
      }
    } catch {
      setResult('manual');
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className={styles.shareProduct}>
      <button
        className="button button--outline"
        type="button"
        aria-disabled={sharing}
        onClick={() => void share()}
      >
        Поделиться
      </button>
      {result === 'manual' && (
        <label className={styles.shareLink}>
          Скопируйте ссылку
          <input
            type="url"
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      )}
      <p className={styles.finePrint} role="status">
        {result === 'copied' && 'Ссылка скопирована.'}
        {result === 'manual' && 'Ссылка доступна для ручного копирования.'}
      </p>
    </div>
  );
}
