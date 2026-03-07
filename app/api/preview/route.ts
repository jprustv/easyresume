import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';

export async function GET(req: NextRequest) {
  try {
  const searchParams = req.nextUrl.searchParams;
  const resumeId = searchParams.get('resumeId');

  if (!resumeId) {
    return new NextResponse('Missing Resume ID', { status: 400 });
  }

  // Verify user is authenticated
  const { user, error: authError } = await getServerUser();
  if (!user) {
    return new NextResponse('Authentication required', { status: 401 });
  }

  // Lookup resume — verify it belongs to the requesting user
  const { data: resumeRow, error: resumeError } = await supabaseAdmin
    .from('resumes')
    .select('storage_path, user_id')
    .eq('id', resumeId)
    .single();

  if (resumeError || !resumeRow?.storage_path) {
    console.error('Resume lookup error', resumeError);
    try { Sentry.captureException(resumeError || new Error('Missing storage_path')); await Sentry.flush(2000); } catch {}
    return new NextResponse('Resume not found', { status: 404 });
  }

  if (resumeRow.user_id !== user.id) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const storagePath = resumeRow.storage_path;
  // Assume preview HTML stored alongside PDF by replacing .pdf with .html
  let htmlPath = storagePath;
  if (htmlPath.endsWith('.pdf')) htmlPath = htmlPath.replace(/\.pdf$/i, '.html');
  else htmlPath = `${htmlPath}.html`;

  const { data: htmlData, error: htmlError } = await supabaseAdmin.storage
    .from('resumes')
    .download(htmlPath);

  if (htmlError || !htmlData) {
    console.error('Preview HTML not found', htmlError);
    try { Sentry.captureException(htmlError || new Error('No htmlData')); await Sentry.flush(2000); } catch {}
    return new NextResponse('Preview not found', { status: 404 });
  }
  const text = await htmlData.text();

  return NextResponse.json({ html: text });

  } catch (error) {
    console.error('Preview route error', error);
    try { Sentry.captureException(error); await Sentry.flush(2000); } catch {}
    return new NextResponse('Internal Server Error', { status: 500 });
  }
  
}
