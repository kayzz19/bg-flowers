import { CatalogImage } from '../../../shared/ui/CatalogImage';
import { useState } from 'react';
import { stores } from '../../../shared/config/stores';
import { adoptionLabels, sexLabels, type Pet } from '../model';

export function PetDetails({ pet }: { pet: Pet }) {
  const [index, setIndex] = useState(0);
  const photo = pet.images[index] ?? pet.images[0];
  const address = stores.find(({ id }) => id === pet.storeId)?.address;
  const attributes = [
    { label: 'Пол', value: pet.sex && sexLabels[pet.sex] },
    { label: 'Возраст', value: pet.ageDescription },
    { label: 'Порода', value: pet.breed },
    { label: 'Уход', value: pet.healthNotes },
    { label: 'Магазин', value: address },
  ].filter(({ value }) => value?.trim());

  return (
    <div>
      {photo && <CatalogImage src={photo.url} alt={photo.alt} />}
      {pet.images.length > 1 && (
        <>
          <button
            type="button"
            className="button button--outline"
            aria-label="Предыдущая фотография"
            onClick={() =>
              setIndex(
                (value) => (value + pet.images.length - 1) % pet.images.length,
              )
            }
          >
            ←
          </button>
          <span role="status">
            {' '}
            {index + 1} / {pet.images.length}{' '}
          </span>
          <button
            type="button"
            className="button button--outline"
            aria-label="Следующая фотография"
            onClick={() => setIndex((value) => (value + 1) % pet.images.length)}
          >
            →
          </button>
        </>
      )}
      <p>
        <strong>{adoptionLabels[pet.adoptionStatus]}</strong>
      </p>
      <p>{pet.description}</p>
      {pet.story && <p>{pet.story}</p>}
      {attributes.length > 0 && (
        <dl>
          {attributes.map(({ label, value }) => (
            <div key={label}>
              <dt>
                <strong>{label}</strong>
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
