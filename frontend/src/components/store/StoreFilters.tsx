import { Search } from "lucide-react";

interface StoreFiltersProps {
  isTienda: boolean;
  query: string;
  onQueryChange: (val: string) => void;
  category: string;
  onCategoryChange: (val: string) => void;
  categories: string[];
  material: string;
  onMaterialChange: (val: string) => void;
  materials: string[];
  sizeFilter: string;
  onSizeFilterChange: (val: string) => void;
  minStock: number;
  onMinStockChange: (val: number) => void;
  productType: string;
  onProductTypeChange: (val: string) => void;
  onlyExisting: boolean;
  onOnlyExistingChange: (val: boolean) => void;
}

export function StoreFilters({
  isTienda,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  categories,
  material,
  onMaterialChange,
  materials,
  sizeFilter,
  onSizeFilterChange,
  minStock,
  onMinStockChange,
  productType,
  onProductTypeChange,
  onlyExisting,
  onOnlyExistingChange,
}: StoreFiltersProps) {
  return (
    <div className="grid gap-3 rounded-lg bg-secondary/40 p-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="relative sm:col-span-2 lg:col-span-3">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={
            isTienda
              ? "Buscar miniaturas, pinturas, código de color o removedor…"
              : "Buscar bebidas, sándwiches, snacks…"
          }
          aria-label={
            isTienda ? "Buscar pinturas o miniaturas" : "Buscar en la carta"
          }
          className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <select
        aria-label="Categoría"
        value={category}
        onChange={(e) => onCategoryChange(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="all">Todas las categorías</option>
        {categories.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <select
        aria-label="Material"
        value={material}
        onChange={(e) => onMaterialChange(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="all">
          {isTienda ? "Todos los materiales" : "Todos los ingredientes"}
        </option>
        {materials.map((mat) => (
          <option key={mat} value={mat}>
            {mat}
          </option>
        ))}
      </select>

      <select
        aria-label="Tamaño"
        value={sizeFilter}
        onChange={(e) => onSizeFilterChange(e.target.value)}
        className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="all">Todos los tamaños</option>
        <option value="Pequeña">Pequeña</option>
        <option value="Mediana">Mediana</option>
        <option value="Grande">Grande</option>
      </select>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="stock-filter"
          className="text-xs font-semibold text-muted-foreground"
        >
          Cantidad disponible
        </label>
        <input
          id="stock-filter"
          type="number"
          min={0}
          value={minStock}
          onChange={(e) =>
            onMinStockChange(Math.max(0, Number(e.target.value) || 0))
          }
          className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {isTienda && (
        <div className="flex flex-col gap-1">
          <label
            htmlFor="type-filter"
            className="text-xs font-semibold text-muted-foreground"
          >
            Tipo de producto
          </label>
          <select
            id="type-filter"
            aria-label="Tipo de producto"
            value={productType}
            onChange={(e) => onProductTypeChange(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">Todos los productos</option>
            <option value="Miniaturas">Miniaturas</option>
            <option value="Pinturas">Pinturas</option>
            <option value="Primers">Primers</option>
            <option value="Removedores">Removedores</option>
            <option value="Pinceles">Pinceles</option>
            <option value="Accesorios">Accesorios</option>
          </select>
        </div>
      )}

      <label className="flex h-10 cursor-pointer items-center gap-2 self-end rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground">
        <input
          type="checkbox"
          checked={onlyExisting}
          onChange={(e) => onOnlyExistingChange(e.target.checked)}
          className="h-4 w-4 accent-plum"
        />
        Solo disponibles
      </label>
    </div>
  );
}
