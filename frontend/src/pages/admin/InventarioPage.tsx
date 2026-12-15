import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ImagePlus,
  Minus,
  Package,
  Palette,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import type {
  Product,
  ProductSize,
  StoreScope,
} from "@/data/catalog";
import {
  useCategoriesQuery,
  useProductsQuery,
} from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { formatCOP } from "@/lib/utils";

const FALLBACK_CATEGORIES: Record<StoreScope, string[]> = {
  tienda: ["DND", "Impresión 3D", "Warhammer 40K"],
  pinturas: [
    "Pinturas Acrílicas",
    "Primers y Tintas",
    "Removedores y Solventes",
    "Pinceles y Herramientas",
  ],
  cafeteria: ["Bebidas calientes", "Bebidas frías", "Comida y snacks"],
};

export function InventarioPage() {
  const queryClient = useQueryClient();
  const { data: products = [] } = useProductsQuery();
  const { data: categories = [] } = useCategoriesQuery();

  const [storeFilter, setStoreFilter] = useState<"all" | StoreScope>("all");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [store, setStore] = useState<StoreScope>("tienda");
  const [category, setCategory] = useState("DND");
  const [type, setType] = useState("Miniaturas");
  const [size, setSize] = useState<ProductSize>("Mediana");
  const [material, setMaterial] = useState("Resina");
  const [finish, setFinish] = useState("En gris");
  const [brand, setBrand] = useState("");
  const [colorCode, setColorCode] = useState("");
  const [hasColorSwatch, setHasColorSwatch] = useState(false);
  const [colorHex, setColorHex] = useState("#1d4ed8");
  const [price, setPrice] = useState(95000);
  const [stock, setStock] = useState(5);
  const [available, setAvailable] = useState(true);
  const [description, setDescription] = useState("");
  const [isExclusive, setIsExclusive] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [creatingCat, setCreatingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSupportsColor, setNewCatSupportsColor] = useState(false);

  useEffect(() => {
    document.title = "Inventario Total | Empresa Senju Lab";
  }, []);

  const moduleCategories = useMemo(() => {
    const fromDb = categories.filter((c) => c.store === store);
    if (fromDb.length > 0) return fromDb;
    return FALLBACK_CATEGORIES[store].map((catName, idx) => ({
      id: `fallback-${store}-${idx}`,
      name: catName,
      store,
      supportsColor: store === "pinturas" && catName.includes("Pinturas"),
    }));
  }, [categories, store]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (storeFilter !== "all" && p.store !== storeFilter) return false;
      if (
        q &&
        !`${p.name} ${p.category} ${p.material} ${p.brand ?? ""} ${p.colorCode ?? ""}`
          .toLowerCase()
          .includes(q)
      )
        return false;
      return true;
    });
  }, [products, storeFilter, search]);

  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const lowStockCount = products.filter((p) => p.stock <= 4).length;
  const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);

  const handleStoreChange = (next: StoreScope) => {
    setStore(next);
    const nextCats = categories.filter((c) => c.store === next);
    const defaultCat =
      nextCats[0]?.name ?? FALLBACK_CATEGORIES[next][0] ?? "General";
    setCategory(defaultCat);
    if (next === "cafeteria") {
      setType("Bebidas");
      setMaterial("Café / Lácteos");
      setFinish("Fresco");
      setHasColorSwatch(false);
    } else if (next === "pinturas") {
      setType("Pinturas");
      setMaterial("Acrílico");
      setFinish("Mate");
      setHasColorSwatch(true);
    } else {
      setType("Miniaturas");
      setMaterial("Resina");
      setFinish("En gris");
      setHasColorSwatch(false);
    }
  };

  const resetForm = () => {
    setEditingId(undefined);
    setName("");
    setStore("tienda");
    setCategory("DND");
    setType("Miniaturas");
    setSize("Mediana");
    setMaterial("Resina");
    setFinish("En gris");
    setBrand("");
    setColorCode("");
    setHasColorSwatch(false);
    setColorHex("#1d4ed8");
    setPrice(95000);
    setStock(5);
    setAvailable(true);
    setDescription("");
    setIsExclusive(false);
    setImageUrl(null);
  };

  const loadForEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setStore(p.store);
    setCategory(p.category);
    setType(p.type);
    setSize(p.size);
    setMaterial(p.material);
    setFinish(p.finish);
    setBrand(p.brand ?? "");
    setColorCode(p.colorCode ?? "");
    setHasColorSwatch(Boolean(p.colorHex));
    setColorHex(p.colorHex ?? "#1d4ed8");
    setPrice(p.price);
    setStock(p.stock);
    setAvailable(p.available !== false);
    setDescription(p.description);
    setIsExclusive(Boolean(p.isExclusive));
    setImageUrl(p.imageUrl ?? null);
  };

  const handleImageUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await apiFetch<{ url: string }>("/api/uploads/image", {
        method: "POST",
        body: form,
      });
      setImageUrl(res.url);
      toast.success("Imagen subida correctamente.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al subir imagen.",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        store,
        category,
        type,
        size,
        material: material.trim() || "Estándar",
        finish: finish.trim() || "Estándar",
        brand: brand.trim() || null,
        colorCode: colorCode.trim() || null,
        colorHex: hasColorSwatch ? colorHex : null,
        price: Number(price) || 0,
        stock: Math.max(0, Number(stock) || 0),
        available,
        description:
          description.trim() || "Producto registrado desde Inventario.",
        isExclusive,
        imageUrl,
      };
      return editingId
        ? apiFetch(`/api/products/${editingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : apiFetch("/api/products", {
            method: "POST",
            body: JSON.stringify(payload),
          });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success(
        editingId
          ? `Producto "${name}" actualizado.`
          : `Producto "${name}" creado.`,
      );
      resetForm();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Error al guardar.");
    },
  });

  const stockMutation = useMutation({
    mutationFn: ({ id, delta }: { id: string; delta: number }) =>
      apiFetch(`/api/products/${id}/stock`, {
        method: "PATCH",
        body: JSON.stringify({ delta }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
    },
  });

  const availabilityMutation = useMutation({
    mutationFn: ({ id, nextAvailable }: { id: string; nextAvailable: boolean }) =>
      apiFetch(`/api/products/${id}/availability`, {
        method: "PATCH",
        body: JSON.stringify({ available: nextAvailable }),
      }),
    onSuccess: async (_, vars) => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success(
        vars.nextAvailable
          ? "Producto marcado como Disponible."
          : "Producto marcado como No disponible.",
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Error al cambiar estado.");
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ category: { name: string } }>("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          name: newCatName.trim(),
          store,
          supportsColor: newCatSupportsColor,
        }),
      }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      setCategory(res.category.name);
      if (newCatSupportsColor) setHasColorSwatch(true);
      setNewCatName("");
      setCreatingCat(false);
      toast.success(`Categoría "${res.category.name}" creada.`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo crear.");
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/categories/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success("Categoría eliminada.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success("Producto eliminado.");
    },
  });

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Inventario Total
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Control unificado en PostgreSQL de Tienda y Cafetería, con subida de
        imágenes.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-semibold text-muted-foreground">
            Referencias / Unidades
          </p>
          <p className="mt-2 font-display text-2xl font-bold">
            {products.length} refs · {totalUnits} u.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-semibold text-muted-foreground">
            Stock bajo (≤ 4 u.)
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-plum">
            {lowStockCount} productos
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-semibold text-muted-foreground">
            Valor total en inventario
          </p>
          <p className="mt-2 font-display text-2xl font-bold">
            {formatCOP(totalValue)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar en inventario..."
                className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm"
              />
            </div>
            <select
              aria-label="Filtrar por módulo"
              value={storeFilter}
              onChange={(e) =>
                setStoreFilter(e.target.value as "all" | StoreScope)
              }
              className="h-10 rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="all">Todo (Tienda + Pinturas + Cafetería)</option>
              <option value="tienda">Solo Tienda</option>
              <option value="pinturas">Solo Pinturas e Insumos</option>
              <option value="cafeteria">Solo Cafetería</option>
            </select>
          </div>

          <div className="grid gap-3 md:hidden">
            {filtered.map((item) => {
              const isAvailable = item.available !== false;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-border bg-card p-4 panel-shadow"
                >
                  <div className="flex items-start gap-3">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/40">
                        {item.colorHex ? (
                          <span
                            className="h-6 w-6 rounded-full border border-border"
                            style={{ backgroundColor: item.colorHex }}
                          />
                        ) : (
                          <Package className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-foreground">
                            {item.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.category}
                            {item.brand ? ` · ${item.brand}` : ""}
                            {item.colorCode ? ` · Ref. ${item.colorCode}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            availabilityMutation.mutate({
                              id: item.id,
                              nextAvailable: !isAvailable,
                            })
                          }
                          className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                            isAvailable
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "border-destructive/30 bg-destructive/15 text-destructive"
                          }`}
                        >
                          {isAvailable ? "Disponible" : "No disponible"}
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                        <span className="font-display text-sm font-bold">
                          {formatCOP(item.price)}
                        </span>
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            aria-label={`Restar stock ${item.name}`}
                            onClick={() =>
                              stockMutation.mutate({ id: item.id, delta: -1 })
                            }
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span
                            className={`w-7 text-center text-sm font-bold ${
                              item.stock <= 4 ? "text-destructive" : ""
                            }`}
                          >
                            {item.stock}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            aria-label={`Sumar stock ${item.name}`}
                            onClick={() =>
                              stockMutation.mutate({ id: item.id, delta: 1 })
                            }
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => loadForEdit(item)}
                            className="cursor-pointer text-xs font-bold text-plum hover:underline"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            aria-label={`Eliminar ${item.name}`}
                            onClick={() => deleteMutation.mutate(item.id)}
                            className="cursor-pointer text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-card panel-shadow md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3.5">Producto</th>
                  <th className="p-3.5">Módulo</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5">Precio</th>
                  <th className="p-3.5">Stock</th>
                  <th className="p-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filtered.map((item) => {
                  const isAvailable = item.available !== false;
                  return (
                    <tr key={item.id} className="hover:bg-secondary/20">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-10 w-10 shrink-0 rounded-lg border border-border object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/40">
                              <Package className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          {item.colorHex && (
                            <span
                              title={item.colorCode || item.colorHex}
                              className="h-5 w-5 shrink-0 rounded-full border border-border shadow-xs"
                              style={{ backgroundColor: item.colorHex }}
                            />
                          )}
                          <div>
                            <p className="font-bold text-foreground">
                              {item.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.category}
                              {item.brand ? ` · ${item.brand}` : ""}
                              {item.colorCode ? ` · Ref. ${item.colorCode}` : ""}
                              {" · "}
                              {item.material} ({item.size})
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 capitalize">{item.store}</td>
                      <td className="p-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            availabilityMutation.mutate({
                              id: item.id,
                              nextAvailable: !isAvailable,
                            })
                          }
                          className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                            isAvailable
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "border-destructive/30 bg-destructive/15 text-destructive"
                          }`}
                        >
                          {isAvailable ? "Disponible" : "No disponible"}
                        </button>
                      </td>
                    <td className="p-3.5 font-display font-bold">
                      {formatCOP(item.price)}
                    </td>
                    <td className="p-3.5">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Restar stock ${item.name}`}
                          onClick={() =>
                            stockMutation.mutate({ id: item.id, delta: -1 })
                          }
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span
                          className={`w-7 text-center font-bold ${
                            item.stock <= 4 ? "text-destructive" : ""
                          }`}
                        >
                          {item.stock}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Sumar stock ${item.name}`}
                          onClick={() =>
                            stockMutation.mutate({ id: item.id, delta: 1 })
                          }
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => loadForEdit(item)}
                          className="cursor-pointer text-xs font-bold text-plum hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar ${item.name}`}
                          onClick={() => deleteMutation.mutate(item.id)}
                          className="cursor-pointer text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            saveMutation.mutate();
          }}
          className="space-y-3.5 self-start rounded-2xl border border-border bg-card p-5 panel-shadow"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Package className="h-4 w-4 text-plum" aria-hidden="true" />
            {editingId ? "Editar producto" : "Nuevo producto"}
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Nombre
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre del producto"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <ImagePlus className="h-3.5 w-3.5 text-plum" />
              Foto del producto
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={(e) => handleImageUpload(e.target.files?.[0] ?? null)}
              className="block w-full rounded-md border border-input bg-background px-2 py-1.5 text-xs"
            />
            {uploadingImage && (
              <p className="mt-1 text-xs text-muted-foreground">
                Subiendo imagen...
              </p>
            )}
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Vista previa"
                className="mt-2 h-24 w-full rounded-lg border border-border object-cover"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Módulo
              </label>
              <select
                value={store}
                onChange={(e) => handleStoreChange(e.target.value as StoreScope)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="tienda">Tienda</option>
                <option value="pinturas">Pinturas e Insumos</option>
                <option value="cafeteria">Cafetería</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Tamaño
              </label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as ProductSize)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="Pequeña">Pequeña</option>
                <option value="Mediana">Mediana</option>
                <option value="Grande">Grande</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between gap-1">
                  <label className="block text-xs font-semibold text-muted-foreground">
                    Categoría
                  </label>
                  <button
                    type="button"
                    onClick={() => setCreatingCat((v) => !v)}
                    className="cursor-pointer text-[11px] font-bold text-plum hover:underline"
                  >
                    {creatingCat ? "Cerrar" : "+ Nueva"}
                  </button>
                </div>
                <select
                  value={category}
                  onChange={(e) => {
                    const chosen = e.target.value;
                    setCategory(chosen);
                    const meta = moduleCategories.find((c) => c.name === chosen);
                    if (meta?.supportsColor) setHasColorSwatch(true);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {moduleCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  {!moduleCategories.some((c) => c.name === category) &&
                    category && <option value={category}>{category}</option>}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                  Tipo
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  <option value="Miniaturas">Miniaturas</option>
                  <option value="Pinturas">Pinturas</option>
                  <option value="Primers">Primers</option>
                  <option value="Removedores">Removedores</option>
                  <option value="Pinceles">Pinceles</option>
                  <option value="Accesorios">Accesorios</option>
                  <option value="Bebidas">Bebidas</option>
                  <option value="Comida">Comida</option>
                </select>
              </div>
            </div>

            {creatingCat && (
              <div className="space-y-2 rounded-xl border border-plum/30 bg-secondary/45 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-foreground">
                    Nueva categoría en {store}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreatingCat(false)}
                    className="cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ej: Removedores, Tintas Wash, Barniz..."
                  className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-xs"
                />
                <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold">
                  <input
                    type="checkbox"
                    checked={newCatSupportsColor}
                    onChange={(e) => setNewCatSupportsColor(e.target.checked)}
                    className="h-3.5 w-3.5 accent-plum"
                  />
                  Usa código y muestra de color
                </label>
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    !newCatName.trim() || createCategoryMutation.isPending
                  }
                  onClick={() => createCategoryMutation.mutate()}
                  className="w-full"
                >
                  Guardar categoría
                </Button>

                {categories.filter((c) => c.store === store).length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {categories
                      .filter((c) => c.store === store)
                      .map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold"
                        >
                          {c.name}
                          <button
                            type="button"
                            aria-label={`Eliminar categoría ${c.name}`}
                            onClick={() => deleteCategoryMutation.mutate(c.id)}
                            className="cursor-pointer text-muted-foreground hover:text-destructive"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {(store === "pinturas" ||
            type === "Pinturas" ||
            type === "Primers" ||
            type === "Removedores") && (
            <div className="space-y-2.5 rounded-xl border border-border bg-secondary/35 p-3">
              <p className="flex items-center gap-1.5 text-xs font-bold text-plum">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                Detalles de pintura o insumo
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    Marca (opcional)
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Citadel, Vallejo..."
                    className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    Código / Ref.
                  </label>
                  <input
                    type="text"
                    value={colorCode}
                    onChange={(e) => setColorCode(e.target.value)}
                    placeholder="Ej: VAL-70.950"
                    className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={hasColorSwatch}
                  onChange={(e) => setHasColorSwatch(e.target.checked)}
                  className="h-4 w-4 accent-plum"
                />
                Incluir muestra visual de color
              </label>

              {hasColorSwatch && (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Color de la pintura"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-input bg-card p-0.5"
                  />
                  <input
                    type="text"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="h-8 flex-1 rounded-md border border-input bg-card px-2 font-mono text-xs"
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Material / Base
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Acabado / Formato
              </label>
              <input
                type="text"
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Precio (COP)
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Stock inicial
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value) || 0)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background p-2.5 text-sm"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => setAvailable(e.target.checked)}
              className="h-4 w-4 accent-plum"
            />
            Disponible para la venta en la página
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={isExclusive}
              onChange={(e) => setIsExclusive(e.target.checked)}
              className="h-4 w-4 accent-plum"
            />
            Marcar como producto exclusivo / exhibición
          </label>

          <div className="flex gap-2 pt-1">
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1"
            >
              {editingId ? "Guardar cambios" : "Crear producto"}
            </Button>
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancelar
              </Button>
            )}
          </div>
        </form>
      </div>
    </WorkspaceShell>
  );
}
