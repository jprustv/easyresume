import { headers } from 'next/headers';
import CoverLetterClient from '../../components/CoverLetterClient';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { NotificationProvider } from '../../contexts/NotificationContext';
import { AuthProvider } from '../../contexts/AuthContext';

export const metadata = {
  title: 'AI Cover Letter Generator — EasyResume',
  description:
    'Generate a professional, job-tailored cover letter in seconds. AI-powered, styled to match your resume template. Start for free.',
};

export default async function CoverLetterPage() {
  const h = await headers();
  const accept = (h && typeof h.get === 'function') ? h.get('accept-language') || '' : '';
  const initialLanguage: 'en' | 'pt' = accept.toLowerCase().includes('pt') ? 'pt' : 'en';

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <AuthProvider>
          <CoverLetterClient />
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}
