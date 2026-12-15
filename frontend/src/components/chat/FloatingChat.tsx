import { useState } from "react";
import { ExternalLink, MessageCircle, Send, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { usePublicConfigQuery } from "@/hooks/useSenjuQueries";
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_NUMBER } from "@/lib/whatsapp";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
}

const QUICK_TOPICS = [
  {
    label: "Reservar mesa",
    answer:
      "Puedes reservar mesas para DND, Warhammer 40K o pintura en /reservas o directo por WhatsApp.",
  },
  {
    label: "Cómo funcionan los puntos",
    answer:
      "Cada compra suma 1 punto en tu tarjeta QR. En la compra 06 recibes una miniatura gratis y en la 11 un 50% de descuento en miniaturas grandes.",
  },
  {
    label: "Impresión 3D",
    answer:
      "Imprimimos en resina y filamento PLA. Puedes subir tu archivo STL/3MF desde /impresion o escribirnos por WhatsApp.",
  },
];

export function FloatingChat() {
  const { data: cfg } = usePublicConfigQuery();
  const whatsappNumber = cfg?.whatsappNumber || DEFAULT_WHATSAPP_NUMBER;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "¡Hola! Bienvenido a Senju Lab. ¿En qué te ayudamos hoy?",
    },
  ]);

  const sendMessage = (text: string, customReply?: string) => {
    const clean = text.trim();
    if (!clean) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: clean,
    };

    const replyText =
      customReply ??
      "Gracias por escribirnos. Si necesitas atención inmediata para reservas o pedidos, continúa por WhatsApp con un clic abajo.";

    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: "bot",
      text: replyText,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Chat de Senju Lab"
          className="animate-chat-pop w-[330px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-border bg-card panel-shadow"
        >
          <div className="hero-surface flex items-center justify-between px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/senju-logo-badge.jpg"
                alt="Senju Lab"
                className="h-8 w-8 rounded-full border border-accent/40 object-cover"
              />
              <div>
                <p className="font-display text-sm font-bold">Asistente Senju</p>
                <p className="text-[11px] text-primary-foreground/75">
                  Café · 3D · Miniaturas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar chat"
              className="cursor-pointer rounded-md p-1 text-primary-foreground/80 hover:bg-primary-foreground/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-72 space-y-2.5 overflow-y-auto p-4 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.sender === "user"
                    ? "ml-auto max-w-[85%] rounded-xl bg-primary px-3 py-2 text-primary-foreground"
                    : "mr-auto max-w-[85%] rounded-xl bg-secondary px-3 py-2 text-secondary-foreground"
                }
              >
                {msg.text}
              </div>
            ))}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => sendMessage(topic.label, topic.answer)}
                  className="cursor-pointer rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-secondary/60"
                >
                  {topic.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-border bg-background p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Escribe tu consulta..."
                aria-label="Mensaje para Senju Lab"
                className="h-9 flex-1 rounded-md border border-input bg-card px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Enviar mensaje"
                className="h-9 w-9"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>

            <a
              href={buildWhatsAppUrl(
                whatsappNumber,
                "Hola Senju Lab, tengo una consulta desde la web.",
              )}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-1.5 rounded-md bg-plum px-3 py-2 text-xs font-semibold text-plum-foreground hover:bg-plum/90"
            >
              Continuar por WhatsApp
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Cerrar chat flotante" : "Abrir chat flotante"}
        className="animate-pulse-ring flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-plum text-plum-foreground shadow-lg transition-transform hover:scale-105"
      >
        {open ? (
          <X className="h-6 w-6" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
