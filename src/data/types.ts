export interface ModifierConfig {
  name: string;       // "SUGAR", "SIZE"
  values: string[];   // ["+", "++", "+++"] or ["S", "M", "L"]
  default: number;    // starting index (0-based)
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  mods?: string[];
  modifiers?: ModifierConfig[];
  description?: string;
  image?: string;
  video?: string;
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

export type FocusColumn = 'categories' | 'items' | 'detail' | 'order';
