export enum ResendTemplateId {
  DOWNLOAD_EN = 'b81a970e-c44a-49c6-8495-856ba1aa6757',
  DOWNLOAD_PT = '3c26cff1-6c4a-454c-ae85-9003c6edfccd',
  EXPIRY_REMINDER_EN = '340d92b4-0b60-4490-aa35-a9887d1c4bd9',
  EXPIRY_REMINDER_PT = 'd7827b5a-7efd-44c7-812c-a0856a54f8c2',
}

export type SupportedLanguage = 'en' | 'pt';

export function getResendTemplateIdByLanguage(language?: string): ResendTemplateId {
  if (language === 'pt') return ResendTemplateId.DOWNLOAD_PT;
  return ResendTemplateId.DOWNLOAD_EN;
}
