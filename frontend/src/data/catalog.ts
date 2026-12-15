export type ProductCategory = string;

export type ProductType =
  | "Miniaturas"
  | "Pinturas"
  | "Removedores"
  | "Primers"
  | "Pinceles"
  | "Accesorios"
  | "Bebidas"
  | "Comida";

export type ProductSize = "Pequeña" | "Mediana" | "Grande";

export type StoreScope = "tienda" | "cafeteria" | "pinturas";

export interface CatalogCategoryItem {
  id: string;
  name: string;
  store: StoreScope;
  supportsColor: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  material: string;
  finish: string;
  brand?: string | null;
  colorCode?: string | null;
  colorHex?: string | null;
  type: ProductType | string;
  size: ProductSize;
  available?: boolean;
  isExclusive?: boolean;
  description: string;
  price: number;
  stock: number;
  store: StoreScope;
  imageUrl?: string;
}

export interface PromoItem {
  id: string;
  code: string;
  discountPercent: number;
  title: string;
  description: string;
  category: "Tienda" | "Cafetería" | "Todo";
  startDate: string;
  validUntil: string;
  active: boolean;
  usageCount: number;
}

export const STORE_PRODUCTS: Product[] = [
  {
    id: "beholder-tirano",
    name: "Beholder, Tirano del Ojo",
    category: "DND",
    material: "Resina",
    finish: "En gris",
    type: "Miniaturas",
    size: "Grande",
    isExclusive: true,
    description:
      "Una pieza central imponente para encuentros legendarios de tus campañas.",
    price: 210000,
    stock: 3,
    store: "tienda",
  },
  {
    id: "caballero-reino",
    name: "Caballero del Reino",
    category: "DND",
    material: "Resina",
    finish: "En gris",
    type: "Miniaturas",
    size: "Pequeña",
    description:
      "Guerrero con capa y escudo para comandar tu próxima aventura.",
    price: 95000,
    stock: 8,
    store: "tienda",
  },
  {
    id: "cofre-mimic",
    name: "Cofre Mimic",
    category: "DND",
    material: "Resina",
    finish: "En gris",
    type: "Miniaturas",
    size: "Pequeña",
    description:
      "El clásico peligro de mazmorra con lengua, dientes y mucha personalidad.",
    price: 78000,
    stock: 5,
    store: "tienda",
  },
  {
    id: "dragon-bronce",
    name: "Dragón de Bronce",
    category: "DND",
    material: "Resina",
    finish: "En gris",
    type: "Miniaturas",
    size: "Grande",
    isExclusive: true,
    description:
      "Dragón de mesa con alas extendidas y base escénica texturizada.",
    price: 185000,
    stock: 4,
    store: "tienda",
  },
  {
    id: "paladin-circuito",
    name: "Paladín del Circuito",
    category: "Impresión 3D",
    material: "Resina",
    finish: "En gris",
    type: "Miniaturas",
    size: "Mediana",
    isExclusive: true,
    description:
      "Figura original de estética tecno-medieval, impresa y acabada en Senju Lab.",
    price: 125000,
    stock: 4,
    store: "tienda",
  },
  {
    id: "intercessor-alba",
    name: "Intercessor del Alba",
    category: "Warhammer 40K",
    material: "Resina",
    finish: "En gris",
    type: "Miniaturas",
    size: "Mediana",
    description:
      "Miniatura de infantería futurista con armadura detallada, lista para pintar y jugar.",
    price: 165000,
    stock: 6,
    store: "tienda",
  },
];

export const CAFE_PRODUCTS: Product[] = [
  {
    id: "cafe-espresso-doble",
    name: "Espresso Doble del Gremio",
    category: "Bebidas calientes",
    material: "Origen Colombia",
    finish: "Caliente · 60 ml",
    type: "Bebidas",
    size: "Pequeña",
    description:
      "Extracción intensa de café de especialidad tostado medio para arrancar la campaña.",
    price: 7500,
    stock: 25,
    store: "cafeteria",
  },
  {
    id: "cafe-latte-senju",
    name: "Latte Senju Vainilla",
    category: "Bebidas calientes",
    material: "Leche entera / avena",
    finish: "Caliente · 12 oz",
    type: "Bebidas",
    size: "Mediana",
    isExclusive: true,
    description:
      "Espresso doble con leche vaporizada sedosa y toque artesanal de vainilla.",
    price: 11500,
    stock: 20,
    store: "cafeteria",
  },
  {
    id: "cafe-soda-cian",
    name: "Soda Italiana Cian",
    category: "Bebidas frías",
    material: "Frutos azules y limón",
    finish: "Fría · 16 oz",
    type: "Bebidas",
    size: "Grande",
    isExclusive: true,
    description:
      "Bebida refrescante de la casa inspirada en los colores del laboratorio.",
    price: 13000,
    stock: 18,
    store: "cafeteria",
  },
  {
    id: "cafe-cold-brew",
    name: "Cold Brew 18 Horas",
    category: "Bebidas frías",
    material: "Extracción en frío",
    finish: "Fría · 12 oz",
    type: "Bebidas",
    size: "Mediana",
    description:
      "Café macerado en frío de notas achocolatadas y baja acidez para sesiones largas.",
    price: 12000,
    stock: 14,
    store: "cafeteria",
  },
  {
    id: "comida-sandwich-brioche",
    name: "Sándwich Brioche Taberna",
    category: "Comida y snacks",
    material: "Pan brioche artesanal",
    finish: "Recién prensado",
    type: "Comida",
    size: "Grande",
    description:
      "Jamón ahumado, queso mozzarella, tomate confitado y pesto suave de albahaca.",
    price: 18500,
    stock: 12,
    store: "cafeteria",
  },
  {
    id: "comida-brownie-dado",
    name: "Brownie Crítico D20",
    category: "Comida y snacks",
    material: "Cacao 70%",
    finish: "Porción individual",
    type: "Comida",
    size: "Pequeña",
    description:
      "Brownie húmedo de chocolate oscuro con nueces tostadas.",
    price: 9500,
    stock: 15,
    store: "cafeteria",
  },
];

export const ACTIVE_PROMOS: PromoItem[] = [
  {
    id: "promo-senju10",
    code: "SENJU10",
    discountPercent: 10,
    title: "10% Club Senju",
    description:
      "Descuento vigente en cualquier miniatura o bebida del laboratorio.",
    category: "Todo",
    startDate: "2026-12-01",
    validUntil: "2026-12-31",
    active: true,
    usageCount: 14,
  },
  {
    id: "promo-pintura15",
    code: "PRIMERAPINTURA",
    discountPercent: 15,
    title: "15% en Tienda",
    description:
      "Aplica para miniaturas, impresiones en resina y accesorios de pintura.",
    category: "Tienda",
    startDate: "2026-12-05",
    validUntil: "2026-12-30",
    active: true,
    usageCount: 6,
  },
  {
    id: "promo-cafe20",
    code: "MESACAFE20",
    discountPercent: 20,
    title: "20% en Carta de Cafetería",
    description:
      "Válido en bebidas frías, cafés calientes y comida durante tus partidas.",
    category: "Cafetería",
    startDate: "2026-12-01",
    validUntil: "2026-12-28",
    active: true,
    usageCount: 9,
  },
];
