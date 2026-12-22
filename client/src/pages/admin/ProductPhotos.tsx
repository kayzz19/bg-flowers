import { CatalogImage } from '../../shared/ui/CatalogImage';
import { useState, type ChangeEvent } from 'react';
import { adminProductsApi } from '../../entities/catalog/adminProductsApi';
import type { ProductImage } from '../../entities/catalog/model';
import styles from './AdminPage.module.css';

export function ProductPhotos({
  images,
  limit = 6,
  onChange,
  onUploading,
}: {
  images: ProductImage[];
  limit?: number;
  onChange: (images: ProductImage[]) => void;
  onUploading: (uploading: boolean) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function upload(event: ChangeEvent<HTMLInputElement>, index?: number) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || uploading) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError('Выберите JPEG, PNG или WebP до 10 МБ.');
      return;
    }

    setUploading(true);
    onUploading(true);
    setError('');
    try {
      const { url } = await adminProductsApi.upload(file);
      onChange(
        index === undefined
          ? [...images, { url, alt: '' }]
          : images.map((image, position) =>
              position === index ? { ...image, url } : image,
            ),
      );
    } catch {
      setError(
        'Не удалось загрузить фото. Проверьте формат и повторите попытку.',
      );
    } finally {
      setUploading(false);
      onUploading(false);
    }
  }

  function move(index: number, position: number) {
    const list = [...images];
    const [image] = list.splice(index, 1);
    if (!image) return;
    list.splice(position, 0, image);
    onChange(list);
  }

  return (
    <fieldset className={styles.fields}>
      <legend>Фотографии</legend>
      <p>JPEG, PNG или WebP до 10 МБ. Первая фотография будет основной.</p>
      <label>
        Добавить фото
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading || images.length >= limit}
          onChange={(event) => void upload(event)}
        />
      </label>
      {uploading && <p role="status">Загружаем фотографию…</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {images.map((image, index) => (
        <div className={styles.adminPhoto} key={image.url}>
          <CatalogImage
            width="112"
            height="96"
            src={image.url}
            alt={image.alt}
          />
          <label>
            Описание фото {index + 1}
            <input
              required
              maxLength={250}
              value={image.alt}
              disabled={uploading}
              onChange={(event) =>
                onChange(
                  images.map((entry, current) =>
                    current === index
                      ? { ...entry, alt: event.target.value }
                      : entry,
                  ),
                )
              }
            />
          </label>
          <label>
            Заменить фото {index + 1}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(event) => void upload(event, index)}
            />
          </label>
          <div className={styles.actions}>
            <button
              type="button"
              className="button button--outline"
              disabled={uploading || index === 0}
              onClick={() => move(index, index - 1)}
            >
              Выше
            </button>
            <button
              type="button"
              className="button button--outline"
              disabled={uploading || index === images.length - 1}
              onClick={() => move(index, index + 1)}
            >
              Ниже
            </button>
            <button
              type="button"
              className="button button--outline"
              disabled={uploading}
              onClick={() =>
                onChange(images.filter((_, current) => current !== index))
              }
            >
              Убрать
            </button>
          </div>
        </div>
      ))}
    </fieldset>
  );
}
