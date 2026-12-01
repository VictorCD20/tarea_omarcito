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

export const createSaleSchema = z.object({
  customerId: z.string().min(1, "Selecciona un cliente."),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Selecciona un producto."),
        quantity: z.number().int("La cantidad debe ser entera.").positive("La cantidad debe ser mayor a cero.").max(9999),
      })
    )
    .min(1, "Agrega al menos un producto.")
    .max(50),
  initialPaymentCents: z.number().int("El pago inicial debe ser un entero en centavos.").min(0, "No puede ser negativo."),
});

export const paymentSchema = z.object({
  amountCents: z.number().int("El abono debe ser un entero en centavos.").positive("El abono debe ser mayor a cero."),
});
