import { useState, type FormEvent } from 'react';
import { adminPetsApi } from '../../entities/catalog/adminRecordsApi';
import type { ProductImage } from '../../entities/catalog/model';
import { adoptionLabels, sexLabels, type Pet } from '../../entities/pets/model';
import { PetDetails } from '../../entities/pets/ui/PetDetails';
import { stores } from '../../shared/config/stores';
import { AdminRecords, type RecordEditorProps } from './AdminRecords';
import { ProductPhotos } from './ProductPhotos';
import styles from './AdminPage.module.css';

const statuses = { published: 'Опубликован', hidden: 'Скрыт' };

export function AdminPets({ onSessionEnd }: { onSessionEnd: () => void }) {
  return (
    <AdminRecords
      api={adminPetsApi}
      onSessionEnd={onSessionEnd}
      title={(pet) => pet.name}
      statusOf={(pet) => (pet.isPublished ? 'published' : 'hidden')}
      statuses={statuses}
      addLabel="Добавить котика"
      editor={PetEditor}
      preview={(pet) => (
        <>
          <h2>{pet.name}</h2>
          <PetDetails pet={pet} />
        </>
      )}
    />
  );
}

function PetEditor({
  record,
  busy,
  onSave,
  onCancel,
  onDirty,
}: RecordEditorProps<Pet>) {
  const [images, setImages] = useState<ProductImage[]>(record?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploading) return;
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) ?? '').trim();
    const name = read('name');
    const description = read('description');
    const isPublished = form.has('published');
    const status = read('adoption');
    const sex = read('sex');
    const adoptionStatus =
      status === 'resident' ||
      status === 'looking-for-home' ||
      status === 'adopted'
        ? status
        : 'unknown';
    if (!name || !description || (isPublished && !images.length)) {
      setError('Заполните имя и описание. Для публикации добавьте фотографию.');
      return;
    }
    setError('');
    onSave({
      name,
      description,
      images,
      adoptionStatus,
      isPublished,
      story: read('story') || undefined,
      sex:
        sex === 'male' || sex === 'female' || sex === 'unknown'
          ? sex
          : undefined,
      ageDescription: read('age') || undefined,
      breed: read('breed') || undefined,
      healthNotes: read('health') || undefined,
      sortOrder: read('sort') ? Number(read('sort')) : undefined,
      storeId: read('store') || undefined,
    });
  }

  return (
    <form className={styles.productForm} onInput={onDirty} onSubmit={submit}>
      <h2>{record ? 'Редактировать карточку' : 'Новая карточка котика'}</h2>
      <fieldset className={styles.fields} disabled={busy || uploading}>
        <legend>О котике</legend>
        <label>
          Имя
          <input
            name="name"
            required
            maxLength={150}
            defaultValue={record?.name}
          />
        </label>
        <label>
          Краткое описание
          <textarea
            name="description"
            rows={3}
            required
            maxLength={2000}
            defaultValue={record?.description}
          />
        </label>
        <label>
          История
          <textarea
            name="story"
            rows={4}
            maxLength={4000}
            defaultValue={record?.story}
          />
        </label>
        <label>
          Пол
          <select name="sex" defaultValue={record?.sex ?? ''}>
            <option value="">Не указан</option>
            {Object.entries(sexLabels).map(([key, label]) => (
              <option value={key} key={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Возраст
          <input
            name="age"
            maxLength={150}
            defaultValue={record?.ageDescription}
          />
        </label>
        <label>
          Порода
          <input name="breed" maxLength={150} defaultValue={record?.breed} />
        </label>
        <label>
          Сведения об уходе
          <textarea
            name="health"
            rows={3}
            maxLength={2000}
            defaultValue={record?.healthNotes}
          />
        </label>
        <label>
          Магазин
          <select name="store" defaultValue={record?.storeId ?? ''}>
            <option value="">Не указан</option>
            {stores.map(({ id, address }) => (
              <option value={id} key={id}>
                {address}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      <ProductPhotos
        images={images}
        onUploading={setUploading}
        onChange={(entries) => {
          setImages(entries);
          onDirty();
        }}
      />
      <fieldset className={styles.fields} disabled={busy || uploading}>
        <legend>Публикация</legend>
        <label>
          Статус котика
          <select
            name="adoption"
            defaultValue={record?.adoptionStatus ?? 'unknown'}
          >
            {Object.entries(adoptionLabels).map(([key, label]) => (
              <option value={key} key={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Порядок показа
          <input
            name="sort"
            type="number"
            min="0"
            max="10000"
            step="1"
            defaultValue={record?.sortOrder}
          />
        </label>
        <label className={styles.checkLabel}>
          <input
            name="published"
            type="checkbox"
            defaultChecked={record?.isPublished}
          />{' '}
          Опубликован
        </label>
      </fieldset>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button type="submit" className="button" disabled={busy || uploading}>
          {busy ? 'Сохраняем…' : 'Сохранить карточку'}
        </button>
        <button
          type="button"
          className="button button--outline"
          disabled={busy || uploading}
          onClick={onCancel}
        >
          Отмена
        </button>
      </div>
    </form>
  );
}
