import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Minus, Package, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import type {
  Product,
  ProductCategory,
  ProductSize,
  ProductType,
} from "@/data/catalog";
import { useProductsQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { formatCOP } from "@/lib/utils";

export function InventarioPage() {
  const queryClient = useQueryClient();
  const { data: products = [] } = useProductsQuery();

  const [storeFilter, setStoreFilter] = useState<"all" | "tienda" | "cafeteria">(
    "all",
  );
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [store, setStore] = useState<"tienda" | "cafeteria">("tienda");
  const [category, setCategory] = useState<ProductCategory>("DND");
  const [type, setType] = useState<ProductType>("Miniaturas");
  const [size, setSize] = useState<ProductSize>("Mediana");
  const [material, setMaterial] = useState("Resina");
  const [finish, setFinish] = useState("En gris");
  const [price, setPrice] = useState(95000);
  const [stock, setStock] = useState(5);
  const [description, setDescription] = useState("");
  const [isExclusive, setIsExclusive] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    document.title = "Inventario Total | Empresa Senju Lab";
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (storeFilter !== "all" && p.store !== storeFilter) return false;
      if (q && !`${p.name} ${p.category} ${p.material}`.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [products, storeFilter, search]);

  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const lowStockCount = products.filter((p) => p.stock <= 4).length;
  const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);

  const resetForm = () => {
    setEditingId(undefined);
    setName("");
    setStore("tienda");
    setCategory("DND");
    setType("Miniaturas");
    setSize("Mediana");
    setMaterial("Resina");
    setFinish("En gris");
    setPrice(95000);
    setStock(5);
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
    setPrice(p.price);
    setStock(p.stock);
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
        material,
        finish,
        price: Number(price) || 0,
        stock: Math.max(0, Number(stock) || 0),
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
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
        <section className="space-y-4">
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
                setStoreFilter(e.target.value as "all" | "tienda" | "cafeteria")
              }
              className="h-10 rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="all">Todo (Tienda + Cafetería)</option>
              <option value="tienda">Solo Tienda</option>
              <option value="cafeteria">Solo Cafetería</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border bg-card panel-shadow">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3.5">Producto</th>
                  <th className="p-3.5">Módulo</th>
                  <th className="p-3.5">Tamaño</th>
                  <th className="p-3.5">Precio</th>
                  <th className="p-3.5">Stock</th>
                  <th className="p-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-secondary/20">
                    <td className="p-3.5">
                      <p className="font-bold text-foreground">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.category} · {item.material}
                      </p>
                    </td>
                    <td className="p-3.5 capitalize">{item.store}</td>
                    <td className="p-3.5">{item.size}</td>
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
                ))}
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
                onChange={(e) => {
                  const next = e.target.value as "tienda" | "cafeteria";
                  setStore(next);
                  if (next === "cafeteria") {
                    setCategory("Bebidas calientes");
                    setType("Bebidas");
                  } else {
                    setCategory("DND");
                    setType("Miniaturas");
                  }
                }}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="tienda">Tienda</option>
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

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="DND">DND</option>
                <option value="Impresión 3D">Impresión 3D</option>
                <option value="Warhammer 40K">Warhammer 40K</option>
                <option value="Bebidas calientes">Bebidas calientes</option>
                <option value="Bebidas frías">Bebidas frías</option>
                <option value="Comida y snacks">Comida y snacks</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Tipo
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ProductType)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="Miniaturas">Miniaturas</option>
                <option value="Pinturas">Pinturas</option>
                <option value="Pinceles">Pinceles</option>
                <option value="Accesorios">Accesorios</option>
                <option value="Bebidas">Bebidas</option>
                <option value="Comida">Comida</option>
              </select>
            </div>
          </div>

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
