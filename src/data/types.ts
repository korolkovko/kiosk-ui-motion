export interface MenuItem {
  id: string;
  name: string;
  price: number;
  mods?: string[];
  image: string;
}

export interface Category {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

export type FocusColumn = 'categories' | 'items';
