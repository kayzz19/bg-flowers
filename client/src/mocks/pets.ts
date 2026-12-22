import gingerCat from '../assets/figma/ginger-cat.jpg';
import tabbyCat from '../assets/figma/tabby-cat.jpg';
import type { Pet } from '../entities/pets/model';
import type { PetApi } from '../entities/pets/api';

const pets: Pet[] = [
  {
    id: 'tabby',
    name: 'Полосатый сотрудник',
    images: [
      { url: tabbyCat, alt: 'Полосатый кот у окна цветочного магазина' },
    ],
    description:
      'Полосатый наблюдатель у окна. Ищет ли дом — уточните у волонтёров.',
    adoptionStatus: 'unknown',
    isPublished: true,
  },
  {
    id: 'ginger',
    name: 'Рыжий сотрудник',
    images: [
      { url: gingerCat, alt: 'Рыжий кот на деревянном стуле среди цветов' },
    ],
    description:
      'Рыжий ценитель уютных кресел. Статус и характер уточнит магазин.',
    adoptionStatus: 'unknown',
    isPublished: true,
  },
];

export const demoPetApi: PetApi = {
  async list(signal) {
    signal?.throwIfAborted();
    return pets;
  },
};
