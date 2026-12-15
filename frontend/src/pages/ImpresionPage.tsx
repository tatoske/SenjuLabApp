import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileUp, Printer } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useMyPrintOrdersQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";

export function ImpresionPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: printOrders = [] } = useMyPrintOrdersQuery(Boolean(user));

  const [projectName, setProjectName] = useState("");
  const [material, setMaterial] = useState<"Resina" | "Filamento PLA">(
    "Resina",
  );
  const [scale, setScale] = useState("32 mm");
  const [fileLink, setFileLink] = useState("");
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    document.title = "Encargar impresión 3D | Senju Lab";
  }, []);

  const submitMutation = useMutation({
    mutationFn: () => {
      const form = new FormData();
      form.append("projectName", projectName.trim());
      form.append("material", material);
      form.append("scale", scale);
      form.append("fileLink", fileLink.trim());
      form.append("notes", notes.trim());
      if (modelFile) {
        form.append("file", modelFile);
      }
      return apiFetch("/api/print-orders", {
        method: "POST",
        body: form,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["print-orders"] });
      toast.success("Solicitud de impresión 3D enviada.");
      setProjectName("");
      setFileLink("");
      setModelFile(null);
      setNotes("");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Error al enviar solicitud.",
      );
    },
  });

  return (
    <WorkspaceShell area="cliente">
      <p className="section-kicker">LABORATORIO 3D</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Encargar impresión 3D
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Sube tu archivo (.stl, .obj, .3mf, .zip) o pega un enlace para
        imprimirlo en resina o filamento.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate();
          }}
          className="space-y-4 rounded-2xl border border-border bg-card p-6 panel-shadow"
        >
          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Nombre del proyecto o miniatura
            </label>
            <input
              type="text"
              required
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Ej: Paladín con alabarda"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                Material
              </label>
              <select
                value={material}
                onChange={(e) =>
                  setMaterial(e.target.value as "Resina" | "Filamento PLA")
                }
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="Resina">Resina</option>
                <option value="Filamento PLA">Filamento PLA</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                Escala / tamaño
              </label>
              <input
                type="text"
                value={scale}
                onChange={(e) => setScale(e.target.value)}
                placeholder="28 mm / 32 mm / 75 mm"
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
              <FileUp className="h-4 w-4 text-plum" aria-hidden="true" />
              Subir archivo 3D (.stl, .obj, .3mf, .zip)
            </label>
            <input
              type="file"
              accept=".stl,.obj,.3mf,.zip"
              onChange={(e) => setModelFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-md border border-input bg-background px-3 py-2 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:font-semibold file:text-secondary-foreground"
            />
            {modelFile && (
              <p className="mt-1 text-xs font-semibold text-plum">
                Archivo listo: {modelFile.name}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              O enlace al archivo (Drive, MyMiniFactory, etc.)
            </label>
            <input
              type="url"
              value={fileLink}
              onChange={(e) => setFileLink(e.target.value)}
              placeholder="https://..."
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Indicaciones adicionales
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Base incluida, acabado en gris, piezas separadas..."
              className="w-full rounded-md border border-input bg-background p-3 text-sm"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={submitMutation.isPending}
            className="w-full"
          >
            Enviar solicitud
          </Button>
        </form>

        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Printer className="h-5 w-5 text-plum" aria-hidden="true" />
            Solicitudes recientes
          </h2>
          {printOrders.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Aún no has enviado solicitudes de impresión 3D.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {printOrders.map((order) => (
                <li
                  key={order.id}
                  className="rounded-xl border border-border bg-secondary/40 p-4 text-sm"
                >
                  <p className="section-kicker">{order.material}</p>
                  <p className="mt-1 font-bold text-foreground">
                    {order.projectName}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Escala: {order.scale} · Estado: {order.status}
                  </p>
                  {order.uploadedFileUrl && (
                    <a
                      href={order.uploadedFileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-bold text-plum hover:underline"
                    >
                      Descargar {order.uploadedFileName || "archivo 3D"}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
