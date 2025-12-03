
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const userId = searchParams.get('userId');

  if (!userId) {
    return new NextResponse('Missing User ID', { status: 400 });
  }

  // 1. Verify Payment Status
  const { data: payment, error: dbError } = await supabaseAdmin
    .from('payments')
    .select('has_paid')
    .eq('user_id', userId)
    .single();

  if (dbError || !payment?.has_paid) {
    return new NextResponse('Payment Required', { status: 403 });
  }

  // 2. Download File from Supabase Storage
  const { data: fileData, error: fileError } = await supabaseAdmin.storage
    .from('resumes')
    .download(`${userId}/final.pdf`);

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
