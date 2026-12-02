import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const documentSchema = z.object({
  title: z.string(),
  description: z.string(),
});

export const collections = {
  guide: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/guide' }),
    schema: documentSchema.extend({
      id: z.string(),
      order: z.number().int().positive(),
    }),
  }),
  legal: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/legal' }),
    schema: documentSchema,
  }),
};
