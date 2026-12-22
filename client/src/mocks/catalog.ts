import columbus from '../assets/figma/columbus.jpg';
import gardenBouquet from '../assets/figma/garden-bouquet.jpg';
import hanoi from '../assets/figma/hanoi.jpg';
import littleUniverse from '../assets/figma/little-universe.jpg';
import onlyYou from '../assets/figma/only-you.jpg';
import springInHands from '../assets/figma/spring-in-hands.jpg';
import whitePromise from '../assets/figma/white-promise.jpg';
import pinkMondial from '../assets/figma/pink-mondial.jpg';
import santini from '../assets/figma/santini.jpg';
import warmBouquet from '../assets/figma/warm-bouquet.jpg';
import type { CatalogApi } from '../entities/catalog/api';
import type { Category, Product } from '../entities/catalog/model';
import { filterProducts } from '../entities/catalog/filterProducts';

const categories: Category[] = [
  { id: 'roses', name: 'Розы', kind: 'flower' },
  { id: 'tulips', name: 'Тюльпаны', kind: 'flower' },
  { id: 'ranunculus', name: 'Ранункулюсы', kind: 'flower' },
  { id: 'chrysanthemums', name: 'Хризантемы', kind: 'flower' },
  { id: 'designer', name: 'Авторские', kind: 'bouquet' },
  { id: 'romantic', name: 'Романтические', kind: 'bouquet' },
  { id: 'wedding', name: 'Свадебные', kind: 'bouquet' },
  { id: 'mono', name: 'Монобукеты', kind: 'bouquet' },
  { id: 'seasonal', name: 'Сезонные', kind: 'bouquet' },
  { id: 'boxed', name: 'В коробках', kind: 'bouquet' },
];

const products: Product[] = [
  {
    id: 'pink-mondial',
    name: 'Роза Pink Mondial',
    kind: 'flower',
    unit: 'stem',
    categoryId: 'roses',
    price: 290,
    status: 'available',
    description:
      'Крупный бокал и мягкий розовый оттенок. Для лаконичного монобукета или нежного микса.',
    images: [{ url: pinkMondial, alt: 'Нежно-розовые розы в стеклянной вазе' }],
    tags: ['Проверенная классика', 'Нежность'],
    colors: ['Нежно-розовый', 'Розовый'],
    seasons: ['Круглый год'],
    vaseLifeDays: 10,
    careRecommendations: [
      'Вода: ½ вазы · обновлять ежедневно',
      'Подрезайте стебель под углом',
      'Обновите срез на 1–2 см под углом. Уберите листья ниже воды. Меняйте воду ежедневно. Держите вдали от батарей и прямого солнца.',
    ],
  },
  {
    id: 'columbus',
    name: 'Тюльпан Columbus',
    kind: 'flower',
    unit: 'stem',
    categoryId: 'tulips',
    price: 190,
    status: 'available',
    description:
      'Пышный махровый бутон с белой каймой. Продолжает расти даже после срезки.',
    images: [
      { url: columbus, alt: 'Махровые розовые тюльпаны в стеклянной вазе' },
    ],
    tags: ['Сезонный любимчик'],
    colors: ['Розовый'],
    seasons: ['Весна'],
    vaseLifeDays: 7,
    careRecommendations: [
      'Вода: 5–7 см · прохладная',
      'Обновляйте срез, берегите от тепла',
      'Поставьте в прохладную воду и доливайте её. Держите вдали от тепла и обновляйте срез.',
    ],
  },
  {
    id: 'hanoi',
    name: 'Ранункулюс Hanoi',
    kind: 'flower',
    unit: 'stem',
    categoryId: 'ranunculus',
    price: 390,
    status: 'available',
    description:
      'Сотни тонких лепестков в одном бутоне. Тонкая, воздушная деталь авторской композиции.',
    images: [{ url: hanoi, alt: 'Пудровые ранункулюсы в вазе' }],
    tags: ['Выбор флориста', 'Нежность'],
    colors: ['Пудровый', 'Персиковый'],
    seasons: ['Зима', 'Весна'],
    vaseLifeDays: 10,
    careRecommendations: [
      'Вода: ⅓ вазы · менять каждый день',
      'Нежные стебли не любят тесноту',
      'Меняйте воду каждый день. Обновляйте срез и обращайтесь с полыми стеблями аккуратно.',
    ],
  },
  {
    id: 'santini',
    name: 'Хризантема Santini',
    kind: 'flower',
    unit: 'stem',
    categoryId: 'chrysanthemums',
    price: 220,
    status: 'available',
    description:
      'Небольшие соцветия на ветвистом стебле. Добавляет объём и лёгкость композиции.',
    images: [
      { url: santini, alt: 'Мелкие белые хризантемы на ветвистых стеблях' },
    ],
    tags: ['Долго радует'],
    colors: ['Белый'],
    seasons: ['Круглый год'],
    vaseLifeDays: 14,
    careRecommendations: [
      'Вода: ½ вазы · без нижних листьев',
      'Подрезайте стебли раз в два дня',
      'Снимите нижние листья. Меняйте воду ежедневно, обновляйте срез раз в два дня.',
    ],
  },
  {
    id: 'warm-confession',
    name: 'Тёплое признание',
    kind: 'bouquet',
    unit: 'bouquet',
    categoryId: 'designer',
    price: 4900,
    status: 'available',
    description:
      'Нежный букет в персиково-розовой гамме. Воздушный, тёплый и немного садовый — для дня рождения или слов благодарности.',
    images: [
      { url: warmBouquet, alt: 'Авторский букет в персиково-розовых тонах' },
    ],
    tags: ['Авторский букет', 'Пастельный букет', 'Пастельная', 'Нежный'],
    colors: ['Розовый', 'Персиковый'],
    composition: ['Роза · 5 шт.', 'Пион · 3 шт.', 'Хризантема · 2 шт.'],
    occasions: ['День рождения', 'Благодарность'],
  },
  {
    id: 'only-you',
    name: 'Только ты',
    kind: 'bouquet',
    unit: 'bouquet',
    categoryId: 'romantic',
    price: 3900,
    status: 'available',
    description: 'Романтический · Без лишних слов',
    images: [{ url: onlyYou, alt: 'Красные розы с ветвями эвкалипта' }],
    tags: ['Романтический букет', 'Яркая', 'Лаконичный'],
    colors: ['Красный'],
    composition: ['Роза · 11 шт.', 'Эвкалипт · 3 ветви'],
    occasions: ['Свидание', 'О любви'],
  },
  {
    id: 'white-promise',
    name: 'Белое обещание',
    kind: 'bouquet',
    unit: 'bouquet',
    categoryId: 'wedding',
    price: 6500,
    status: 'available',
    description: 'Свадебный · Для самого важного дня',
    images: [
      { url: whitePromise, alt: 'Белый букет с ранункулюсами и эустомами' },
    ],
    tags: ['Свадебный букет', 'Белая', 'Лаконичный'],
    colors: ['Белый'],
    composition: ['Ранункулюс · 7 шт.', 'Эустома · 5 шт.'],
    occasions: ['Свадьба'],
  },
  {
    id: 'spring-in-hands',
    name: 'Весна в руках',
    kind: 'bouquet',
    unit: 'bouquet',
    categoryId: 'mono',
    price: 2850,
    status: 'available',
    description: 'Монобукет · Маленькое счастье',
    images: [{ url: springInHands, alt: 'Монобукет из розовых тюльпанов' }],
    tags: ['Монобукет', 'Весна', 'Розовая', 'Лаконичный'],
    colors: ['Розовый'],
    composition: ['Тюльпан Columbus · 15 шт.'],
    occasions: ['День рождения', 'Без повода'],
  },
  {
    id: 'garden-letter',
    name: 'Садовое письмо',
    kind: 'bouquet',
    unit: 'bouquet',
    categoryId: 'seasonal',
    price: 4700,
    status: 'available',
    description: 'Сезонный букет в садовом стиле.',
    images: [{ url: gardenBouquet, alt: 'Сезонный букет «Садовое письмо»' }],
    tags: [
      'Сезонный букет',
      'Пастельный букет',
      'Лето',
      'Пастельная',
      'Нежный',
      'Садовый',
    ],
    colors: ['Розовый'],
    composition: ['Ранункулюс · 5 шт.', 'Роза · 5 шт.', 'Хризантема · 3 шт.'],
    occasions: ['День рождения', 'Благодарность'],
  },
  {
    id: 'little-universe',
    name: 'Маленькая вселенная',
    kind: 'bouquet',
    unit: 'bouquet',
    categoryId: 'boxed',
    price: 5900,
    status: 'available',
    description: 'В коробке · Впечатление надолго',
    images: [
      { url: littleUniverse, alt: 'Розы, гортензии и эустомы в коробке' },
    ],
    tags: ['Букет в коробке', 'Пастельная', 'Нежный'],
    colors: ['Розовый'],
    composition: ['Роза · 7 шт.', 'Гортензия · 3 шт.', 'Эустома · 5 шт.'],
    occasions: ['День рождения', 'Благодарность'],
  },
];

export const demoCatalogApi: CatalogApi = {
  async listProducts(query = {}, signal) {
    signal?.throwIfAborted();
    const matches = filterProducts(products, categories, query);
    const start = ((query.page ?? 1) - 1) * (query.limit ?? matches.length);
    return matches.slice(start, start + (query.limit ?? matches.length));
  },
  async getProduct(id, signal) {
    signal?.throwIfAborted();
    const product = products.find(
      (candidate) => candidate.id === id && candidate.status !== 'hidden',
    );
    if (!product) throw new Error('Товар не найден');
    return product;
  },
  async listCategories(signal) {
    signal?.throwIfAborted();
    return categories;
  },
  async listPromotions(signal) {
    signal?.throwIfAborted();
    return [];
  },
};
