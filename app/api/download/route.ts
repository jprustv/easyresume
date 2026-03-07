
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const resumeId = searchParams.get('resumeId');

  if (!resumeId) {
    return new NextResponse('Missing Resume ID', { status: 400 });
  }

  // 1. Authenticate user
  const { user, error: authError } = await getServerUser();
  if (!user) {
    return new NextResponse(authError || 'Not authenticated', { status: 401 });
  }

  // 2. Verify resume belongs to user and get storage path
  const { data: resumeRow, error: resumeError } = await supabaseAdmin
    .from('resumes')
    .select('storage_path, user_id')
    .eq('id', resumeId)
    .single();

  if (resumeError || !resumeRow?.storage_path) {
    console.error('Resume lookup error', resumeError);
    return new NextResponse('Resume not found', { status: 404 });
  }

  if (resumeRow.user_id !== user.id) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  // 3. Download File from Supabase Storage
  const { data: fileData, error: fileError } = await supabaseAdmin.storage
    .from('resumes')
    .download(resumeRow.storage_path);

  if (fileError || !fileData) {
    console.error('File download error', fileError);
    return new NextResponse('File not found', { status: 404 });
  }

  // 4. Stream File to User
  const buffer = await fileData.arrayBuffer();

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Resume_Final.pdf"',
    },
  });
}
