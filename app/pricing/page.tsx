import { headers } from 'next/headers';
import PricingClient from '../../components/PricingClient';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { NotificationProvider } from '../../contexts/NotificationContext';
import { AuthProvider } from '../../contexts/AuthContext';

export const metadata = {
  title: 'Pricing — EasyResume',
  description: 'Simple, transparent pricing. Start free, upgrade to Pro for premium templates.',
};

export default async function PricingPage() {
  const h = await headers();
  const accept = (h && typeof h.get === 'function') ? h.get('accept-language') || '' : '';
  const initialLanguage: 'en' | 'pt' = accept.toLowerCase().includes('pt') ? 'pt' : 'en';

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <AuthProvider>
          <PricingClient />
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}
