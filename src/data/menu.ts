import type { Category } from './types';

export const menuData: Category[] = [
  {
    id: 'new',
    name: 'NEW',
    items: [
      { id: 'new-1', name: 'AMERICANO VULKANO', price: 375, mods: ['HOT', 'SPICY'], image: '/images/drink1.jpg' },
      { id: 'new-2', name: 'MATCHA LATTE', price: 405, image: '/images/drink2.jpg' },
      { id: 'new-3', name: 'COLD BREW TONIC', price: 325, image: '/images/drink3.jpg' },
      { id: 'new-4', name: 'ESPRESSO MARTINI', price: 495, mods: ['18+'], image: '/images/drink4.jpg' },
    ],
  },
  {
    id: 'hot-drinks',
    name: 'HOT DRINKS',
    items: [
      { id: 'hot-1', name: 'AMERICANO', price: 250, image: '/images/drink1.jpg' },
      { id: 'hot-2', name: 'CAPPUCCINO', price: 350, image: '/images/drink2.jpg' },
      { id: 'hot-3', name: 'FLAT WHITE', price: 375, image: '/images/drink3.jpg' },
      { id: 'hot-4', name: 'LATTE', price: 350, image: '/images/drink4.jpg' },
      { id: 'hot-5', name: 'RAF COFFEE', price: 405, image: '/images/drink5.jpg' },
      { id: 'hot-6', name: 'MOCHA', price: 425, mods: ['HOT'], image: '/images/drink6.jpg' },
    ],
  },
  {
    id: 'cold-drinks',
    name: 'COLD DRINKS',
    items: [
      { id: 'cold-1', name: 'AMERICANO VULKANO', price: 375, mods: ['HOT', 'SPICY'], image: '/images/americano-vulkano.png' },
      { id: 'cold-2', name: 'COLLIDER', price: 405, image: '/images/collider.png' },
      { id: 'cold-3', name: 'ULTRA LAGER', price: 325, image: '/images/ultra-lager.png' },
      { id: 'cold-4', name: 'ARE YOU READY?', price: 295, image: '/images/are-you-ready.png' },
      { id: 'cold-5', name: 'JACK DANIELS VERY LONG NAME', price: 699, mods: ['18+'], image: '/images/drink5.jpg' },
      { id: 'cold-6', name: 'DARKWOOD', price: 450, image: '/images/drink6.jpg' },
    ],
  },
  {
    id: 'food',
    name: 'FOOD',
    items: [
      { id: 'food-1', name: 'SANDWICH CLUB', price: 599, image: '/images/drink1.jpg' },
      { id: 'food-2', name: 'CROISSANT', price: 350, image: '/images/drink2.jpg' },
      { id: 'food-3', name: 'AVOCADO TOAST', price: 499, mods: ['VEGAN'], image: '/images/drink3.jpg' },
      { id: 'food-4', name: 'GRANOLA BOWL', price: 450, image: '/images/drink4.jpg' },
      { id: 'food-5', name: 'CHEESE CAKE', price: 399, image: '/images/drink5.jpg' },
    ],
  },
  {
    id: 'merch',
    name: 'MERCH',
    items: [
      { id: 'merch-1', name: 'ZERO CULTURE TEE', price: 2500, image: '/images/drink1.jpg' },
      { id: 'merch-2', name: 'COFFEE MUG', price: 1200, image: '/images/drink2.jpg' },
      { id: 'merch-3', name: 'TOTE BAG', price: 1800, image: '/images/drink3.jpg' },
    ],
  },
];
