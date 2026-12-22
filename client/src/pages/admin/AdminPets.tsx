import { useState } from 'react';
import { adminPetsApi } from '../../entities/catalog/adminRecordsApi';
import type { ProductImage } from '../../entities/catalog/model';
import { adoptionLabels, sexLabels, type Pet } from '../../entities/pets/model';
import { PetDetails } from '../../entities/pets/ui/PetDetails';
import { stores } from '../../shared/config/stores';
import { AdminRecords, type RecordEditorProps } from './AdminRecords';
import { EditorWizard, type DraftResult } from './EditorWizard';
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

  function createDraft(form: FormData): DraftResult<Omit<Pet, 'id'>> {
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
    if (!name || !description)
      return { error: 'Заполните имя и описание.', step: 0 };
    if (isPublished && !images.length) {
      return { error: 'Добавьте фотографию для публикации карточки.', step: 2 };
    }
    return {
      value: {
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
      },
    };
  }

  return (
    <EditorWizard
      title={record ? 'Редактировать карточку' : 'Новая карточка котика'}
      busy={busy}
      uploading={uploading}
      saveLabel="Сохранить карточку"
      createDraft={createDraft}
      onDirty={onDirty}
      onCancel={onCancel}
      onSave={onSave}
      preview={(draft) => (
        <>
          {!draft.isPublished && <p>Карточка сохранится как скрытая.</p>}
          <h2>{draft.name}</h2>
          <div className={styles.productPreviewCard}>
            <PetDetails pet={{ ...draft, id: 'preview' }} />
          </div>
        </>
      )}
      steps={[
        {
          title: 'О котике',
          content: (
            <fieldset className={styles.fields} aria-label="О котике">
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
            </fieldset>
          ),
        },
        {
          title: 'Характеристики',
          content: (
            <fieldset className={styles.fields} aria-label="Характеристики">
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
                <input
                  name="breed"
                  maxLength={150}
                  defaultValue={record?.breed}
                />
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
          ),
        },
        {
          title: 'Фотографии',
          content: (
            <ProductPhotos
              images={images}
              onUploading={setUploading}
              onChange={(entries) => {
                setImages(entries);
                onDirty();
              }}
            />
          ),
        },
        {
          title: 'Публикация',
          content: (
            <fieldset className={styles.fields} aria-label="Публикация">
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
          ),
        },
      ]}
    />
  );
}
