import { z } from "zod/v4";

const sourceCategorySchema = z.enum([
  "identity",
  "endpoint",
  "email",
  "cloud",
  "analyst",
]);

const sourceEventIdSchema = z.string().trim().min(1).max(512);

const actorReferenceSchema = z
  .object({
    kind: z.enum(["user", "service_principal", "device"]),
    sourceId: sourceEventIdSchema,
  })
  .strict();

const assetReferenceSchema = z
  .object({
    kind: z.enum(["endpoint", "cloud_resource"]),
    sourceId: sourceEventIdSchema,
  })
  .strict();

const eventFactSchema = z.union([
  z.string().max(2048),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

const factsSchema = z
  .record(z.string().trim().min(1).max(64), eventFactSchema)
  .refine((facts) => Object.keys(facts).length <= 100, {
    message: "An event can contain at most 100 normalized facts.",
  });

const sourceEventFields = {
  schemaVersion: z.literal("1.0"),
  sourceCategory: sourceCategorySchema,
  sourceSystem: z
    .string()
    .regex(/^[a-z][a-z0-9._-]{0,63}$/),
  sourceEventId: sourceEventIdSchema,
  eventType: z
    .string()
    .regex(/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/)
    .max(128),
  observedAt: z.string().datetime({ offset: true }),
  actor: actorReferenceSchema.optional(),
  asset: assetReferenceSchema.optional(),
  summary: z.string().max(2000).optional(),
  // Adapters must allowlist and redact values; raw vendor payloads do not belong here.
  facts: factsSchema.optional(),
};

const sourceEventObjectSchema = z.object(sourceEventFields).strict();

function limitSerializedSize(value: unknown, context: z.RefinementCtx) {
  const serialized = JSON.stringify(value);
  if (serialized && serialized.length > 64 * 1024) {
    context.addIssue({
      code: "custom",
      message: "A normalized event cannot exceed 64 Ki characters.",
    });
  }
}

/**
 * Adapter input. Tenant and connector identifiers are intentionally absent:
 * trusted ingestion context must assign them, never the submitted event body.
 */
export const sourceEventInputV1Schema =
  sourceEventObjectSchema.superRefine(limitSerializedSize);

/**
 * Stored, normalized event. The platform assigns tenant, connector, ID,
 * receipt-time, and deduplication fields after validating adapter input.
 */
export const canonicalSecurityEventV1Schema = z
  .object({
    ...sourceEventFields,
    eventId: z.string().uuid(),
    organizationId: z.string().uuid(),
    connectorId: z.string().uuid(),
    receivedAt: z.string().datetime({ offset: true }),
    deduplicationFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict()
  .superRefine(limitSerializedSize);

export type SourceEventInputV1 = z.infer<typeof sourceEventInputV1Schema>;
export type CanonicalSecurityEventV1 = z.infer<
  typeof canonicalSecurityEventV1Schema
>;
