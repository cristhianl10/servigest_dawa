/**
 * packages/shared/src/dashboard.ts
 * define contratos, esquemas Zod y tipos compartidos entre API y frontend.
 *
 * Los bloques internos se documentan con comentarios para facilitar su lectura.
 */

import { z } from 'zod';

/**
 * Valor isoDateSchema utilizado en dashboard.
 */
/**
 * Valor isoDateSchema utilizado en dashboard.
 */
const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha esperado: YYYY-MM-DD')
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

/**
 * Esquema de validación esquemaGranularidadPanel para datos de dashboard.
 */
export const esquemaGranularidadPanel = z.enum(['day', 'week']);

/**
 * Esquema de validación esquemaConsultaPanel para datos de dashboard.
 */
export const esquemaConsultaPanel = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
    granularity: esquemaGranularidadPanel.default('day'),
    clientId: z.string().uuid('clientId inválido').optional(),
    categoryId: z.coerce.number().int().positive().optional(),
  })
  .superRefine((value, ctx) => {
    /**
     * Valor from utilizado en dashboard.
     */
/**
 * Valor from utilizado en dashboard.
 */
    const from = value.from.getTime();
    /**
     * Valor to utilizado en dashboard.
     */
/**
 * Valor to utilizado en dashboard.
 */
    const to = value.to.getTime();

    // Condición: from > to.
    if (from > to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'La fecha inicial no puede ser posterior a la final',
      });
      return;
    }

    /**
     * Valor days utilizado en dashboard.
     */
/**
 * Valor days utilizado en dashboard.
 */
    const days = Math.floor((to - from) / 86_400_000) + 1;
    // Condición: days > 366.
    if (days > 366) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to'],
        message: 'El rango máximo permitido es de 366 días',
      });
    }
  });

/**
 * Define el tipo ConsultaPanel para dashboard.
 */
export type ConsultaPanel = z.infer<typeof esquemaConsultaPanel>;
/**
 * Define el tipo GranularidadPanel para dashboard.
 */
export type GranularidadPanel = z.infer<typeof esquemaGranularidadPanel>;

/**
 * Esquema de validación esquemaResumenPanel para datos de dashboard.
 */
export const esquemaResumenPanel = z.object({
  range: z.object({ from: z.string(), to: z.string() }),
  byStatus: z.array(z.object({ status: z.string(), count: z.number() })),
  byPriority: z.array(z.object({ priority: z.string(), count: z.number() })),
  technicianLoad: z.array(
    z.object({
      technicianId: z.string(),
      fullName: z.string(),
      active: z.number(),
      capacity: z.number(),
    })
  ),
  avgResolutionHours: z.number(),
  slaCompliance: z.object({
    within: z.number(),
    total: z.number(),
    percentage: z.number(),
  }),
  overdue: z.number(),
  evolution: z.array(
    z.object({ date: z.string(), created: z.number(), resolved: z.number() })
  ),
});

/**
 * Define el tipo ResumenPanel para dashboard.
 */
export type ResumenPanel = z.infer<typeof esquemaResumenPanel>;

/**
 * Esquema de validación esquemaEvolucionPanel para datos de dashboard.
 */
export const esquemaEvolucionPanel = z.object({
  range: z.object({ from: z.string(), to: z.string() }),
  granularity: esquemaGranularidadPanel,
  evolution: z.array(
    z.object({ date: z.string(), created: z.number(), resolved: z.number() })
  ),
});

/**
 * Define el tipo EvolucionPanel para dashboard.
 */
export type EvolucionPanel = z.infer<typeof esquemaEvolucionPanel>;

/**
 * Esquema de validación esquemaListaCargaTecnicos para datos de dashboard.
 */
export const esquemaListaCargaTecnicos = z.array(
  z.object({
    technicianId: z.string(),
    fullName: z.string(),
    active: z.number(),
    capacity: z.number(),
    available: z.number(),
  })
);

/**
 * Define el tipo ElementoCargaTecnico para dashboard.
 */
export type ElementoCargaTecnico = z.infer<typeof esquemaListaCargaTecnicos>[number];

/**
 * Esquema de validación esquemaMiResumen para datos de dashboard.
 */
export const esquemaMiResumen = z.object({
  range: z.object({ from: z.string(), to: z.string() }),
  total: z.number(),
  byStatus: z.array(z.object({ status: z.string(), count: z.number() })),
  byPriority: z.array(z.object({ priority: z.string(), count: z.number() })),
  overdue: z.number(),
  avgResolutionHours: z.number(),
  slaCompliance: z.object({
    within: z.number(),
    total: z.number(),
    percentage: z.number(),
  }),
});

/**
 * Define el tipo MiResumen para dashboard.
 */
export type MiResumen = z.infer<typeof esquemaMiResumen>;
