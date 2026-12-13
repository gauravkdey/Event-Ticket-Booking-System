/** Emails are compared case-insensitively, so we always store and look them up in this form. */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();
