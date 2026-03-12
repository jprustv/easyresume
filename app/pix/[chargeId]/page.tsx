import { headers } from 'next/headers';
import PixPaymentClient from '../../../components/PixPaymentClient';
import { LanguageProvider } from '../../../contexts/LanguageContext';
import { NotificationProvider } from '../../../contexts/NotificationContext';
import { AuthProvider } from '../../../contexts/AuthContext';

export const metadata = {
  title: 'PIX Payment — EasyResume',
  description: 'Complete your PIX payment.',
};

export default async function PixPaymentPage({ params }: { params: Promise<{ chargeId: string }> }) {
  const { chargeId } = await params;
  const h = await headers();
  const accept = (h && typeof h.get === 'function') ? h.get('accept-language') || '' : '';
  const initialLanguage: 'en' | 'pt' = accept.toLowerCase().includes('pt') ? 'pt' : 'en';

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <AuthProvider>
          <PixPaymentClient chargeId={chargeId} />
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}
