// Общие ссылки сайта. Меняйте здесь — они подставятся на всех страницах.

/**
 * Telegram-бот клуба: все кнопки «Вступить», «Написать в Telegram», «Наш бот».
 * Имя бота временное (старое название) — при переименовании поменять только здесь.
 */
export const TELEGRAM_BOT_URL = 'https://t.me/AuezovITHUBot';

/** GitHub клуба (иконка в шапке и ссылка в подвале). */
export const GITHUB_URL = 'https://github.com/MrP01283/United-Software-Engineers';

/** Год в копирайте подвала. */
export const COPYRIGHT_YEAR = 2026;

/**
 * Компании-партнёры. Ключ (например 'kaznii') указывается в поле `client`
 * у проекта в src/content/projects/*.md — так проект попадает в блок
 * партнёра на странице «Сотрудничество» и получает пометку компании.
 * Тексты о компании — в src/i18n (collab.partner).
 */
export const PARTNERS = {
  kaznii: {
    logo: 'images/partners/kaznii-logo.svg',
    /** Пропорции логотипа (ширина / высота) — чтобы страница не «прыгала» при загрузке. */
    logoWidth: 724,
    logoHeight: 218,
  },
} as const;

export type PartnerId = keyof typeof PARTNERS;
