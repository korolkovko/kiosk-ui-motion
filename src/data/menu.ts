import type { Category } from './types';

export const menuData: Category[] = [
  {
    id: 'new',
    name: 'NEW',
    items: [
      {
        id: 'new-1', name: 'AMERICANO VULKANO', price: 375, mods: ['HOT', 'SPICY'],
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Плотный кофе с нотами жареных орехов, шоколада и карамели',
        image: '/images/drink1.jpg',
      },
      {
        id: 'new-2', name: 'MATCHA LATTE', price: 405,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Японский чай матча с молоком и мягкой пенкой',
        image: '/images/drink2.jpg',
      },
      {
        id: 'new-3', name: 'COLD BREW TONIC', price: 325,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 0 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Холодный кофе с тоником и цитрусовыми нотами',
        image: '/images/drink3.jpg',
      },
      {
        id: 'new-4', name: 'ESPRESSO MARTINI', price: 495, mods: ['18+'],
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
        ],
        description: 'Классический коктейль с эспрессо и ликёром',
        image: '/images/drink4.jpg',
      },
    ],
  },
  {
    id: 'hot-drinks',
    name: 'HOT DRINKS',
    items: [
      {
        id: 'hot-1', name: 'AMERICANO', price: 250,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 0 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Классический эспрессо с горячей водой',
        image: '/images/drink1.jpg',
      },
      {
        id: 'hot-2', name: 'CAPPUCCINO', price: 350,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Эспрессо с молочной пенкой',
        image: '/images/drink2.jpg',
      },
      {
        id: 'hot-3', name: 'FLAT WHITE', price: 375,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 0 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Двойной эспрессо с бархатистым молоком',
        image: '/images/drink3.jpg',
      },
      {
        id: 'hot-4', name: 'LATTE', price: 350,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Мягкий кофе с большим количеством молока',
        image: '/images/drink4.jpg',
      },
      {
        id: 'hot-5', name: 'RAF COFFEE', price: 405,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 2 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Сливочный кофе с ванильным сахаром',
        image: '/images/drink5.jpg',
      },
      {
        id: 'hot-6', name: 'MOCHA', price: 425, mods: ['HOT'],
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 2 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Шоколадный кофе с молоком и какао',
        image: '/images/drink6.jpg',
      },
    ],
  },
  {
    id: 'cold-drinks',
    name: 'COLD DRINKS',
    items: [
      {
        id: 'cold-1', name: 'AMERICANO VULKANO', price: 375, mods: ['HOT', 'SPICY'],
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Плотный кофе с нотами жареных орехов, шоколада и карамели',
        image: '/images/americano-vulkano.png',
      },
      {
        id: 'cold-2', name: 'COLLIDER', price: 405,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Энергичный холодный напиток с кофе и тоником',
        video: '/images/collider.mp4',
      },
      {
        id: 'cold-3', name: 'ULTRA LAGER', price: 325,
        modifiers: [
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Освежающий лагер с цитрусовыми нотами',
        image: '/images/ultra-lager.png',
      },
      {
        id: 'cold-4', name: 'ARE YOU READY?', price: 295,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 0 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Бодрящий энергетический напиток',
        image: '/images/are-you-ready.png',
      },
      {
        id: 'cold-5', name: 'JACK DANIELS VERY LONG NAME', price: 699, mods: ['18+'],
        modifiers: [
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 0 },
        ],
        description: 'Классический виски с колой',
        image: '/images/drink5.jpg',
      },
      {
        id: 'cold-6', name: 'DARKWOOD', price: 450,
        modifiers: [
          { name: 'SUGAR', values: ['+', '++', '+++'], default: 1 },
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Тёмный эль с карамельным послевкусием',
        image: '/images/drink6.jpg',
      },
    ],
  },
  {
    id: 'food',
    name: 'FOOD',
    items: [
      {
        id: 'food-1', name: 'SANDWICH CLUB', price: 599,
        modifiers: [
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Клубный сэндвич с курицей и беконом',
        image: '/images/drink1.jpg',
      },
      {
        id: 'food-2', name: 'CROISSANT', price: 350,
        description: 'Свежий французский круассан',
        image: '/images/drink2.jpg',
      },
      {
        id: 'food-3', name: 'AVOCADO TOAST', price: 499, mods: ['VEGAN'],
        modifiers: [
          { name: 'SIZE', values: ['S', 'M', 'L'], default: 1 },
        ],
        description: 'Тост с авокадо и специями',
        image: '/images/drink3.jpg',
      },
      {
        id: 'food-4', name: 'GRANOLA BOWL', price: 450,
        description: 'Гранола с йогуртом и свежими ягодами',
        image: '/images/drink4.jpg',
      },
      {
        id: 'food-5', name: 'CHEESE CAKE', price: 399,
        description: 'Нежный чизкейк с ягодным соусом',
        image: '/images/drink5.jpg',
      },
    ],
  },
  {
    id: 'merch',
    name: 'MERCH',
    items: [
      { id: 'merch-1', name: 'ZERO CULTURE TEE', price: 2500, description: 'Фирменная футболка', image: '/images/drink1.jpg' },
      { id: 'merch-2', name: 'COFFEE MUG', price: 1200, description: 'Керамическая кружка', image: '/images/drink2.jpg' },
      { id: 'merch-3', name: 'TOTE BAG', price: 1800, description: 'Холщовая сумка', image: '/images/drink3.jpg' },
    ],
  },
];
