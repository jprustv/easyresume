// app/page.tsx
import App from '../App';
import { headers } from 'next/headers';

export default async function Page() {
  const h = await headers();
  const accept = (h && typeof h.get === 'function') ? h.get('accept-language') || '' : '';
  const initialLanguage: 'en' | 'pt' = accept.toLowerCase().includes('pt') ? 'pt' : 'en';
  return <App initialLanguage={initialLanguage} />;
}