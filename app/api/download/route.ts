
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const resumeId = searchParams.get('resumeId');

  if (!resumeId) {
    return new NextResponse('Missing Resume ID', { status: 400 });
  }

  // 1. Verify Payment Status and fetch resume storage path
  // Use ordered query to pick the most recent payment for this resumeId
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

  const { data: resumeRow, error: resumeError } = await supabaseAdmin
    .from('resumes')
    .select('storage_path')
    .eq('id', payment.resume_id)
    .single();

  if (resumeError || !resumeRow?.storage_path) {
    console.error('Resume lookup error', resumeError);
    return new NextResponse('Resume not found', { status: 404 });
  }

  // 2. Download File from Supabase Storage
  const { data: fileData, error: fileError } = await supabaseAdmin.storage
    .from('resumes')
    .download(resumeRow.storage_path);

  if (fileError || !fileData) {
    console.error('File download error', fileError);
    return new NextResponse('File not found', { status: 404 });
  }

  // 3. Stream File to User
  const buffer = await fileData.arrayBuffer();

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Resume_Final.pdf"',
    },
  });
}
