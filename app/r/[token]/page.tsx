import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase';
import { getSharedResume } from '@/lib/resumeManager';
import SharedResumePage from '@/components/SharedResumePage';
import { en } from '@/locales/en';
import { pt } from '@/locales/pt';

interface PageProps {
  params: Promise<{ token: string }>;
}

function detectLocale(acceptLanguage: string): 'en' | 'pt' {
  return acceptLanguage.toLowerCase().includes('pt') ? 'pt' : 'en';
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const resume = await getSharedResume(supabaseAdmin, token);
  if (!resume) return {};

  const title = resume.share_author_name
    ? `${resume.share_author_name}'s Resume — EasyResume`
    : 'Resume — EasyResume';

  return {
    title,
    description: 'View this professional resume created with EasyResume.',
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description: 'View this professional resume created with EasyResume.',
      type: 'website',
    },
  };
}

export default async function SharedResumeRoute({ params }: PageProps) {
  const { token } = await params;
  const resume = await getSharedResume(supabaseAdmin, token);
  if (!resume) notFound();

  const h = await headers();
  const acceptLang = h.get('accept-language') || '';
  const locale = detectLocale(acceptLang);
  const localeStrings = locale === 'pt' ? pt.sharedPage : en.sharedPage;

  return (
    <SharedResumePage
      htmlContent={resume.html_content}
      authorName={resume.share_author_name}
      templateId={resume.template_id}
      locale={localeStrings}
    />
  );
}
