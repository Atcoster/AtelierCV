import { z } from 'zod';

export const CustomHtmlTemplateSchema = z.object({
  version: z.literal(1).default(1),
  html: z.string().min(1).max(49152),
  css: z.string().max(24576).default(''),
  sourceLabel: z.string().trim().max(120).optional(),
  createdAt: z.string().max(64).optional(),
});

export type CustomHtmlTemplate = z.infer<typeof CustomHtmlTemplateSchema>;
