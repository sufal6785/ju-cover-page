import juLogoDataUrl from '../assets/ju-logo.png?inline';

/**
 * Self-hosted, inlined site emblem (data:image/png;base64,...).
 * Zero external network calls (C-04); works offline in Preview, PDF, and DOCX.
 * Users can still upload a custom logo or disable the emblem entirely (C-06).
 */
export const SITE_LOGO_DATA_URL: string = juLogoDataUrl;
