import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Check,
  Gift,
  Minus,
  Plus,
  QrCode,
  ScanLine,
  Search,
  Swords,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { PaymentSuccessModal } from "@/components/feedback/SuccessCelebration";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import type { Product, PromoItem, StoreScope } from "@/data/catalog";
import { useProductsQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { cn, formatCOP } from "@/lib/utils";

interface PosCustomer {
  id: string;
  name: string;
  email: string;
  memberCode: string;
  points: number;
}

interface PosLookupResponse {
  customer: PosCustomer;
  eligibility: {
    eligibleFreeMini06: boolean;
    eligibleHalfOff11: boolean;
  };
}

export function PosVentasPage() {
  const queryClient = useQueryClient();
  const { data: products = [] } = useProductsQuery();

  const [lookupInput, setLookupInput] = useState("SL-100003");
  const [customerData, setCustomerData] = useState<PosLookupResponse | null>(
    null,
  );
  const [searchProd, setSearchProd] = useState("");
  const [storeTab, setStoreTab] = useState<"all" | StoreScope>("all");
  const [posCart, setPosCart] = useState<
    Array<{ product: Product; quantity: number }>
  >([]);
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoItem | null>(null);
  const [rewardApplied, setRewardApplied] = useState<
    "NONE" | "FREE_MINI_06" | "HALF_OFF_11"
  >("NONE");
  const [paymentMethod, setPaymentMethod] = useState<
    "efectivo" | "transferencia" | "tarjeta"
  >("efectivo");
  const [scanning, setScanning] = useState(false);
  const [paidReceipt, setPaidReceipt] = useState<{
    orderNumber: string;
    total: number;
    subtitle: string;
  } | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    document.title = "POS Mostrador | Empresa Senju Lab";
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const lookupCustomer = async (codeOverride?: string) => {
    const q = (codeOverride ?? lookupInput).trim();
    if (!q) return;
    try {
      const res = await apiFetch<PosLookupResponse>(
        `/api/pos/lookup?q=${encodeURIComponent(q)}`,
      );
      setCustomerData(res);
      setRewardApplied("NONE");
      toast.success(
        `Cliente ${res.customer.name} (${res.customer.points} pts) cargado.`,
      );
    } catch (err) {
      setCustomerData(null);
      toast.error(
        err instanceof Error ? err.message : "Cliente no encontrado.",
      );
    }
  };

  const startQrScanner = async () => {
    const Detector = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        };
      }
    ).BarcodeDetector;

    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      toast.info(
        "Escáner por cámara no disponible en este navegador. Ingresa el código SL-XXXXXX manualmente.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);
      setTimeout(async () => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          const detector = new Detector({ formats: ["qr_code"] });
          const timer = setInterval(async () => {
            if (!videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes[0]?.rawValue) {
                clearInterval(timer);
                stream.getTracks().forEach((t) => t.stop());
                setScanning(false);
                setLookupInput(codes[0].rawValue);
                void lookupCustomer(codes[0].rawValue);
              }
            } catch {
              // continue scanning
            }
          }, 400);
        }
      }, 100);
    } catch {
      toast.error("No se pudo acceder a la cámara.");
    }
  };

  const stopScanner = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setScanning(false);
  };

  const filteredProducts = useMemo(() => {
    const q = searchProd.trim().toLowerCase();
    return products.filter((p) => {
      if (storeTab !== "all" && p.store !== storeTab) return false;
      if (
        q &&
        !`${p.name} ${p.category} ${p.brand ?? ""} ${p.colorCode ?? ""}`
          .toLowerCase()
          .includes(q)
      )
        return false;
      return true;
    });
  }, [products, storeTab, searchProd]);

  const addPosItem = (product: Product) => {
    if (product.available === false || product.stock <= 0) return;
    setPosCart((prev) => {
      const found = prev.find((i) => i.product.id === product.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(i.quantity + 1, product.stock) }
            : i,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updatePosQty = (productId: string, delta: number) => {
    setPosCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: Math.min(i.quantity + delta, i.product.stock) }
            : i,
        )
        .filter((i) => i.quantity > 0),
    );
  };

  const subtotal = posCart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  const rewardDiscount = useMemo(() => {
    if (rewardApplied === "FREE_MINI_06") {
      const eligible = posCart
        .filter((i) => i.product.store === "tienda" && i.product.size !== "Grande")
        .map((i) => i.product.price);
      return eligible.length ? Math.min(Math.min(...eligible), 130000) : 0;
    }
    if (rewardApplied === "HALF_OFF_11") {
      const large = posCart
        .filter((i) => i.product.store === "tienda" && i.product.size === "Grande")
        .map((i) => i.product.price);
      return large.length ? Math.round(Math.max(...large) * 0.5) : 0;
    }
    return 0;
  }, [posCart, rewardApplied]);

  const afterReward = Math.max(0, subtotal - rewardDiscount);
  const promoDiscount = appliedPromo
    ? Math.round((afterReward * appliedPromo.discountPercent) / 100)
    : 0;
  const total = Math.max(0, afterReward - promoDiscount);

  const validatePromo = async () => {
    try {
      const res = await apiFetch<{
        ok: boolean;
        message: string;
        promo: PromoItem;
      }>("/api/promos/validate", {
        method: "POST",
        body: JSON.stringify({ code: promoCodeInput, storeScope: "pos" }),
      });
      setAppliedPromo(res.promo);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Código inválido.");
    }
  };

  const posMutation = useMutation({
    mutationFn: () =>
      apiFetch<{
        order: { orderNumber: string; total: number };
        customer: { name: string; memberCode: string; points: number };
      }>("/api/pos/checkout", {
        method: "POST",
        body: JSON.stringify({
          customerId: customerData?.customer.id,
          paymentMethod,
          promoCode: appliedPromo?.code ?? null,
          rewardApplied,
          items: posCart.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      }),
    onSuccess: async (res) => {
      setPosCart([]);
      setAppliedPromo(null);
      setPromoCodeInput("");
      setRewardApplied("NONE");
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      await queryClient.invalidateQueries({ queryKey: ["promos"] });
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      if (customerData) {
        setCustomerData((prev) =>
          prev
            ? {
                ...prev,
                customer: { ...prev.customer, points: res.customer.points },
              }
            : null,
        );
      }
      setPaidReceipt({
        orderNumber: res.order.orderNumber,
        total: res.order.total,
        subtitle: `Cliente: ${res.customer.name} · Puntos actuales: ${res.customer.points}`,
      });
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Error al cobrar venta POS.",
      );
    },
  });

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA · MOSTRADOR</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        POS Mostrador y QR
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Escanea o busca la tarjeta QR del cliente, canjea premios 06/11,
        descuenta stock e ingresa efectivo automáticamente a Caja Menor.
      </p>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-card p-5 panel-shadow">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <QrCode className="h-5 w-5 text-plum" aria-hidden="true" />
              1. Identificar tarjeta QR del cliente
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Código SL-100003 o correo"
                className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm"
              />
              <Button type="button" onClick={() => lookupCustomer()}>
                <ScanLine className="h-4 w-4" aria-hidden="true" />
                Buscar QR
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={scanning ? stopScanner : startQrScanner}
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {scanning ? "Detener cámara" : "Escanear"}
              </Button>
            </div>

            {scanning && (
              <video
                ref={videoRef}
                className="mt-3 h-48 w-full rounded-xl bg-black object-cover"
                muted
                playsInline
              />
            )}

            {customerData && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-plum/30 bg-secondary/50 p-4">
                <div>
                  <p className="section-kicker">
                    {customerData.customer.memberCode}
                  </p>
                  <p className="text-lg font-bold">
                    {customerData.customer.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {customerData.customer.email}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-bold text-plum">
                    {customerData.customer.points} pts
                  </p>
                  <div className="mt-1 flex gap-1.5">
                    {customerData.eligibility.eligibleFreeMini06 && (
                      <span className="rounded-full bg-plum px-2 py-0.5 text-[10px] font-bold text-plum-foreground">
                        Apto 06 Gratis
                      </span>
                    )}
                    {customerData.eligibility.eligibleHalfOff11 && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                        Apto 11 -50%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={searchProd}
                  onChange={(e) => setSearchProd(e.target.value)}
                  placeholder="Agregar producto de tienda o cafetería..."
                  className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm"
                />
              </div>
              <select
                value={storeTab}
                onChange={(e) =>
                  setStoreTab(e.target.value as "all" | StoreScope)
                }
                className="h-10 rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="all">Todo</option>
                <option value="tienda">Tienda</option>
                <option value="pinturas">Pinturas</option>
                <option value="cafeteria">Cafetería</option>
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => {
                const isUnavailable = p.available === false;
                const disabled = isUnavailable || p.stock <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => addPosItem(p)}
                    className="flex cursor-pointer flex-col justify-between rounded-xl border border-border bg-card p-3.5 text-left transition-colors hover:bg-secondary/40 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="section-kicker">{p.store}</p>
                        {disabled && (
                          <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-bold text-destructive">
                            {isUnavailable ? "No disponible" : "Agotado"}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        {p.colorHex && (
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-border"
                            style={{ backgroundColor: p.colorHex }}
                          />
                        )}
                        <p className="font-bold text-foreground">{p.name}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {p.colorCode ? `${p.colorCode} · ` : ""}
                        {p.size} · Stock: {p.stock}
                      </p>
                    </div>
                    <p className="mt-3 font-display text-base font-bold text-plum">
                      {formatCOP(p.price)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="self-start rounded-2xl border border-border bg-card p-5 panel-shadow xl:sticky xl:top-24">
          <h2 className="text-xl font-bold">Cuenta Mostrador</h2>

          {posCart.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Selecciona productos para armar la venta.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <ul className="space-y-2.5">
                {posCart.map(({ product, quantity }) => (
                  <li
                    key={product.id}
                    className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatCOP(product.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => updatePosQty(product.id, -1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-5 text-center font-bold">
                        {quantity}
                      </span>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-7 w-7"
                        onClick={() => updatePosQty(product.id, 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>

              {customerData && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Canje de fidelización
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRewardApplied("NONE")}
                      className={cn(
                        "cursor-pointer rounded-md border py-1.5 text-[11px] font-bold",
                        rewardApplied === "NONE"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border",
                      )}
                    >
                      Sin canje
                    </button>
                    <button
                      type="button"
                      disabled={!customerData.eligibility.eligibleFreeMini06}
                      onClick={() => setRewardApplied("FREE_MINI_06")}
                      className={cn(
                        "inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border py-1.5 text-[11px] font-bold disabled:opacity-40",
                        rewardApplied === "FREE_MINI_06"
                          ? "border-plum bg-plum text-plum-foreground"
                          : "border-border",
                      )}
                    >
                      <Gift className="h-3 w-3" />
                      06 Gratis
                    </button>
                    <button
                      type="button"
                      disabled={!customerData.eligibility.eligibleHalfOff11}
                      onClick={() => setRewardApplied("HALF_OFF_11")}
                      className={cn(
                        "inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border py-1.5 text-[11px] font-bold disabled:opacity-40",
                        rewardApplied === "HALF_OFF_11"
                          ? "border-plum bg-plum text-plum-foreground"
                          : "border-border",
                      )}
                    >
                      <Swords className="h-3 w-3" />
                      11 -50%
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                  <Tag className="h-3.5 w-3.5 text-plum" />
                  Cupón
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value)}
                    placeholder="SENJU10"
                    className="h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-xs uppercase"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={validatePromo}
                  >
                    Validar
                  </Button>
                </div>
                {appliedPromo && (
                  <p className="flex items-center gap-1 text-xs font-semibold text-plum">
                    <Check className="h-3.5 w-3.5" />
                    {appliedPromo.code} (-{appliedPromo.discountPercent}%)
                  </p>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
                  Método de pago
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["efectivo", "transferencia", "tarjeta"] as const).map(
                    (pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={cn(
                          "cursor-pointer rounded-md border py-1.5 text-xs font-bold capitalize",
                          paymentMethod === pm
                            ? "border-plum bg-plum text-plum-foreground"
                            : "border-border",
                        )}
                      >
                        {pm}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="space-y-1 border-t border-border pt-3 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatCOP(subtotal)}</span>
                </div>
                {rewardDiscount + promoDiscount > 0 && (
                  <div className="flex justify-between font-semibold text-plum">
                    <span>Descuentos</span>
                    <span>-{formatCOP(rewardDiscount + promoDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 text-lg font-bold">
                  <span>Total</span>
                  <span className="font-display">{formatCOP(total)}</span>
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                disabled={posMutation.isPending}
                onClick={() => posMutation.mutate()}
                className="btn-shimmer w-full"
              >
                Cobrar y sumar punto
              </Button>
            </div>
          )}
        </aside>
      </div>

      <PaymentSuccessModal
        open={Boolean(paidReceipt)}
        orderNumber={paidReceipt?.orderNumber ?? ""}
        total={paidReceipt?.total ?? 0}
        pointsEarned={1}
        subtitle={paidReceipt?.subtitle}
        onClose={() => setPaidReceipt(null)}
      />
    </WorkspaceShell>
  );
}
