export const PRIORIDADES = ['CRITICA', 'ALTA', 'MEDIA', 'BAJA'] as const;
export type Prioridad = (typeof PRIORIDADES)[number];

export const HORAS_SLA: Record<Prioridad, number> = {
  CRITICA: 4,
  ALTA: 8,
  MEDIA: 24,
  BAJA: 72,
};
