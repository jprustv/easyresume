
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { supabaseAdmin } from '@/lib/supabase';
import { randomUUID } from 'crypto';
import { getServerUser } from '@/lib/getServerUser';

export async function POST(req: NextRequest) {
  try {
    const { user, error: authError } = await getServerUser();
    if (!user) {
      return NextResponse.json({ error: authError || 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const userId = user.id;
    const type = formData.get('type') as string; // 'final'
    const templateId = formData.get('templateId') as string | null;

    if (!file || !type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate file size (max 10MB) and type
    const MAX_FILE_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File too large (max 10MB)' }, { status: 400 });
    }
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are accepted' }, { status: 400 });
    }

  const arrayBuffer = await file.arrayBuffer();
  const htmlContent = formData.get('html') as string | null;
  let existingResumeId = formData.get('existingResumeId') as string | null;

    // Server-side fallback: if client didn't provide an existing resume ID,
    // look for the user's most recently auto-saved resume (has html_content
    // but no storage_path yet). This prevents creating blank duplicates even
    // when client-side state timing causes the ID to be missing.
    if (!existingResumeId) {
      const { data: candidate } = await supabaseAdmin
        .from('resumes')
        .select('id')
        .eq('user_id', userId)
        .is('storage_path', null)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();
      if (candidate?.id) {
        existingResumeId = candidate.id;
        console.debug('Upload route: auto-resolved existing resume', existingResumeId);
      }
    }

    // If the client sent an existing resume ID, reuse it (avoids creating blank duplicates)
    const resumeId = existingResumeId || randomUUID();
    const storagePath = `${userId}/resumes/${resumeId}.pdf`;

    // Upload to Supabase Storage (Private Bucket), upsert when reusing existing
    const { error: uploadError } = await supabaseAdmin.storage
      .from('resumes')
      .upload(storagePath, arrayBuffer, {
        contentType: 'application/pdf',
        upsert: !!existingResumeId,
      });

    if (uploadError) {
      console.error('Supabase Upload Error:', uploadError);
      try { Sentry.captureException(uploadError); await Sentry.flush(2000); } catch {}
      throw new Error('Upload failed');
    }

    // Record / update this resume in the database so it can be linked to payments later
    let resumeRow: { id: string };
    if (existingResumeId) {
      // Update existing resume's storage path
      const { error: dbError, data } = await supabaseAdmin
        .from('resumes')
        .update({ storage_path: storagePath, status: 'generated', ...(templateId ? { template_id: templateId } : {}) })
        .eq('id', existingResumeId)
        .select('id')
        .single();

      if (dbError || !data) {
        console.error('Supabase DB Error (resumes update):', dbError);
        try { Sentry.captureException(dbError); await Sentry.flush(2000); } catch {}
        throw new Error('Resume record update failed');
      }
      resumeRow = data;
    } else {
      const { error: dbError, data } = await supabaseAdmin
        .from('resumes')
        .insert({
          id: resumeId,
          user_id: userId,
          storage_path: storagePath,
          status: 'generated',
          ...(templateId ? { template_id: templateId } : {}),
        })
        .select('id')
        .single();

      if (dbError || !data) {
        console.error('Supabase DB Error (resumes insert):', dbError);
        try { Sentry.captureException(dbError); await Sentry.flush(2000); } catch {}
        throw new Error('Resume record creation failed');
      }
      resumeRow = data;
    }

    // Optionally store the preview HTML alongside the PDF so it's available on success pages
    // Track whether the html upload succeeded so the client can detect it.
  let htmlUploaded = false;
  let htmlPathUploaded: string | null = null;
    if (htmlContent) {
      try {
        const htmlPath = `${userId}/resumes/${resumeId}.html`;
        const htmlBuffer = Buffer.from(htmlContent, 'utf8');
        const { error: htmlUploadError } = await supabaseAdmin.storage
          .from('resumes')
          .upload(htmlPath, htmlBuffer, { contentType: 'text/html', upsert: !!existingResumeId });

        if (htmlUploadError) {
          console.warn('Failed to upload preview HTML', htmlUploadError);
        } else {
          htmlUploaded = true;
          htmlPathUploaded = htmlPath;
          console.debug('Uploaded preview HTML to', htmlPath);
        }
      } catch (err) {
        console.warn('Failed saving preview HTML', err);
        try { Sentry.captureException(err); await Sentry.flush(2000); } catch {}
      }
    }

  return NextResponse.json({ success: true, resumeId: resumeRow.id, htmlUploaded, htmlPath: htmlPathUploaded });
  } catch (error) {
    try { Sentry.captureException(error); await Sentry.flush(2000); } catch {}
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}