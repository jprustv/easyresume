export enum ResendTemplateId {
  DOWNLOAD_EN = 'b81a970e-c44a-49c6-8495-856ba1aa6757',
  DOWNLOAD_PT = '3c26cff1-6c4a-454c-ae85-9003c6edfccd',
  EXPIRY_REMINDER_EN = 'TODO_CREATE_IN_RESEND_DASHBOARD',
  EXPIRY_REMINDER_PT = 'TODO_CREATE_IN_RESEND_DASHBOARD',
}

export type SupportedLanguage = 'en' | 'pt';

export function getResendTemplateIdByLanguage(language?: string): ResendTemplateId {
  if (language === 'pt') return ResendTemplateId.DOWNLOAD_PT;
  return ResendTemplateId.DOWNLOAD_EN;
}
