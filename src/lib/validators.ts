import { z } from "zod";

export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-()+.]/g, "").replace(/^52(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^\d{10}$/, "El teléfono debe tener 10 dígitos."));

export const customerSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(120),
  phone: phoneSchema,
  email: z.union([z.literal(""), z.string().trim().email("Correo inválido.")]).optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(120),
  priceCents: z.number().int().positive("El precio debe ser mayor a cero."),
  description: z.string().trim().max(500).optional(),
});

export const reasonSchema = z.object({
  reason: z.string().trim().min(3, "El motivo es obligatorio (mínimo 3 caracteres).").max(300),
});
