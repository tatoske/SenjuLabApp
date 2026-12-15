export interface LabEvent {
  id: string;
  category: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  location: string;
  capacity: number;
  videoUrl?: string;
}

export const LAB_EVENTS: LabEvent[] = [
  {
    id: "taller-primera-miniatura",
    category: "Comunidad",
    title: "Taller: Tu primera miniatura",
    description:
      "Aprende limpieza, imprimación y capas base. Incluye una miniatura de práctica.",
    date: "2026-12-18",
    startTime: "17:00",
    endTime: "19:30",
    location: "Senju Lab",
    capacity: 10,
  },
  {
    id: "laboratorio-impresion-3d",
    category: "Impresión 3D",
    title: "Laboratorio de impresión 3D",
    description:
      "Recorrido por el proceso de impresión y sesión de preguntas sobre tus proyectos.",
    date: "2026-12-19",
    startTime: "15:00",
    endTime: "17:00",
    location: "Senju Lab",
    capacity: 12,
  },
];
