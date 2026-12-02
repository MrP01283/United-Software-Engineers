import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PARTNERS, type PartnerId } from './config';

/** Текст на трёх языках. */
const localized = z.object({ ru: z.string(), kk: z.string(), en: z.string() });
/** Список пунктов на трёх языках. */
const localizedList = z.object({
  ru: z.array(z.string()).min(1),
  kk: z.array(z.string()).min(1),
  en: z.array(z.string()).min(1),
});
const partnerIds = Object.keys(PARTNERS) as [PartnerId, ...PartnerId[]];

/**
 * Блог: src/content/blog/<язык>/<slug>.md
 * Один и тот же slug в папках ru/kk/en = одна запись на трёх языках
 * (переключатель языков ведёт между ними).
 */
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

/**
 * Проекты: src/content/projects/<slug>.md — один файл, тексты на трёх языках внутри.
 * Подписи статусов и типов — в src/i18n (projects.status, projects.types).
 */
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: localized,
    /** Одна фраза — видна на свёрнутой карточке. */
    summary: localized,
    /** «Задача»: зачем проект и какую проблему решает. */
    task: localized,
    /** «Возможности»: 3–6 пунктов. */
    features: localizedList,
    /** «Инструменты»: языки, фреймворки, библиотеки. */
    stack: z.array(z.string()).min(1),
    type: z.enum(['bot', 'plugin', 'desktop', 'web', 'mobile']),
    status: z.enum(['active', 'done', 'idea', 'updating']),
    /** Компания-заказчик (ключ из PARTNERS в src/config.ts). */
    client: z.enum(partnerIds).optional(),
    /** Публичная ссылка: бот, сайт или открытый код. Для закрытого кода не указывать. */
    link: z
      .object({
        url: z.string().url(),
        type: z.enum(['telegram', 'web', 'github']),
      })
      .optional(),
    /** Порядок на странице (меньше — выше). */
    order: z.number().default(100),
  }),
});

export const collections = { blog, projects };
