import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  try {
  const searchParams = req.nextUrl.searchParams;
  const resumeId = searchParams.get('resumeId');

  if (!resumeId) {
    return new NextResponse('Missing Resume ID', { status: 400 });
  }

  // Verify payment status for this resumeId
  const { data: payments, error: paymentsError } = await supabaseAdmin
    .from('payments')
    .select('has_paid, resume_id, created_at')
    .eq('resume_id', resumeId)
    .eq('has_paid', true)
    .order('created_at', { ascending: false })
    .limit(1);

  if (paymentsError) {
    return new NextResponse('Payment Required', { status: 403 });
  }

  const payment = Array.isArray(payments) && payments.length > 0 ? payments[0] : null;

  if (!payment || !payment.has_paid || !payment.resume_id) {
    return new NextResponse('Payment Required', { status: 403 });
  }

  // Lookup resume and attempt to fetch HTML preview from storage
  const { data: resumeRow, error: resumeError } = await supabaseAdmin
    .from('resumes')
    .select('storage_path')
    .eq('id', payment.resume_id)
    .single();

  if (resumeError || !resumeRow?.storage_path) {
    console.error('Resume lookup error', resumeError);
    try { Sentry.captureException(resumeError || new Error('Missing storage_path')); await Sentry.flush(2000); } catch {}
    return new NextResponse('Resume not found', { status: 404 });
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
