import type { Category, ProductKind } from './model';

const categoryNames = {
  flower: [
    ['peonies', 'Пионы'],
    ['hydrangeas', 'Гортензии'],
    ['eustomas', 'Эустомы'],
    ['alstroemerias', 'Альстромерии'],
    ['gerberas', 'Герберы'],
    ['carnations', 'Гвоздики'],
    ['lilies', 'Лилии'],
    ['irises', 'Ирисы'],
    ['freesias', 'Фрезии'],
    ['orchids', 'Орхидеи'],
    ['matthiola', 'Маттиола'],
    ['dahlias', 'Георгины'],
    ['delphiniums', 'Дельфиниумы'],
    ['anemones', 'Анемоны'],
    ['sunflowers', 'Подсолнухи'],
    ['gypsophilas', 'Гипсофила'],
    ['dried-flowers', 'Сухоцветы'],
    ['greenery', 'Декоративная зелень'],
  ],
  bouquet: [
    ['mixed-bouquets', 'Сборные букеты'],
    ['compact-bouquets', 'Мини-букеты'],
    ['large-bouquets', 'Большие букеты'],
    ['basket-arrangements', 'Композиции в корзинах'],
    ['vase-arrangements', 'Композиции в вазах'],
    ['dried-arrangements', 'Букеты из сухоцветов'],
    ['birthday-bouquets', 'На день рождения'],
    ['anniversary-bouquets', 'На юбилей'],
    ['gratitude-bouquets', 'В знак благодарности'],
    ['holiday-bouquets', 'Праздничные букеты'],
    ['interior-arrangements', 'Интерьерные композиции'],
  ],
} as const;

export const starterCategories: Category[] = (
  ['flower', 'bouquet'] satisfies ProductKind[]
).flatMap((kind) =>
  categoryNames[kind].map(([id, name]) => ({ id, name, kind })),
);

export const starterCategoryIds = new Set(
  starterCategories.map(({ id }) => id),
);

export const catalogSeasons = ['Весна', 'Лето', 'Осень', 'Зима', 'Круглый год'];

export const bouquetOptions = {
  occasion: [
    'День рождения',
    'Свидание',
    'О любви',
    'Свадьба',
    'Благодарность',
    'Без повода',
    'Юбилей',
    'Годовщина',
    'Выпускной',
    'Новоселье',
    'Рождение ребёнка',
    'День матери',
    '8 Марта',
    'Новый год',
  ],
  palette: [
    'Пастельная',
    'Белая',
    'Розовая',
    'Яркая',
    'Красная',
    'Сиреневая',
    'Персиковая',
    'Кремовая',
    'Контрастная',
    'Монохромная',
  ],
  style: [
    'Нежный',
    'Лаконичный',
    'Садовый',
    'Классический',
    'Воздушный',
    'Современный',
    'Рустикальный',
  ],
};

export const colorOptions = [
  'Белый',
  'Кремовый',
  'Жёлтый',
  'Оранжевый',
  'Персиковый',
  'Розовый',
  'Нежно-розовый',
  'Красный',
  'Бордовый',
  'Сиреневый',
  'Фиолетовый',
  'Голубой',
  'Синий',
  'Зелёный',
  'Разноцветный',
];

export const compositionOptions = [
  'Роза',
  'Пионовидная роза',
  'Тюльпан',
  'Пион',
  'Гортензия',
  'Эустома',
  'Альстромерия',
  'Гвоздика',
  'Гербера',
  'Хризантема',
  'Ранункулюс',
  'Гипсофила',
  'Эвкалипт',
  'Рускус',
  'Лимониум',
  'Маттиола',
  'Фрезия',
];
