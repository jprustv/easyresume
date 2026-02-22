import { headers } from 'next/headers';
import DashboardClient from '../../components/DashboardClient';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { NotificationProvider } from '../../contexts/NotificationContext';
import { AuthProvider } from '../../contexts/AuthContext';

export const metadata = {
  title: 'My Resumes — EasyResume',
  description: 'Manage your saved resumes',
};

export default async function DashboardPage() {
  const h = await headers();
  const accept = (h && typeof h.get === 'function') ? h.get('accept-language') || '' : '';
  const initialLanguage: 'en' | 'pt' = accept.toLowerCase().includes('pt') ? 'pt' : 'en';

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <AuthProvider>
          <DashboardClient />
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}
