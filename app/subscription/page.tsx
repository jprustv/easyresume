import { headers } from 'next/headers';
import SubscriptionClient from '../../components/SubscriptionClient';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { NotificationProvider } from '../../contexts/NotificationContext';
import { AuthProvider } from '../../contexts/AuthContext';

export const metadata = {
  title: 'Subscription — EasyResume',
  description: 'Manage your EasyResume subscription, billing and payment details.',
};

export default async function SubscriptionPage() {
  const h = await headers();
  const accept = (h && typeof h.get === 'function') ? h.get('accept-language') || '' : '';
  const initialLanguage: 'en' | 'pt' = accept.toLowerCase().includes('pt') ? 'pt' : 'en';

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <AuthProvider>
          <SubscriptionClient />
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}
