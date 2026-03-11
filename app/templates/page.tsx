import { headers } from 'next/headers';
import TemplatesClient from '../../components/TemplatesClient';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { NotificationProvider } from '../../contexts/NotificationContext';
import { AuthProvider } from '../../contexts/AuthContext';

export const metadata = {
  title: 'Resume Templates — EasyResume',
  description:
    'Browse 22 professionally designed, ATS-optimized resume templates. Choose from modern, classic, creative, and executive styles — start for free.',
};

export default async function TemplatesPage() {
  const h = await headers();
  const accept = (h && typeof h.get === 'function') ? h.get('accept-language') || '' : '';
  const initialLanguage: 'en' | 'pt' = accept.toLowerCase().includes('pt') ? 'pt' : 'en';

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <AuthProvider>
          <TemplatesClient />
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}
