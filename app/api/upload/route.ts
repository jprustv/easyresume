
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { supabaseAdmin } from '@/lib/supabase';
import { randomUUID } from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const userId = formData.get('userId') as string;
    const type = formData.get('type') as string; // 'final'

    if (!file || !userId || !type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

  const arrayBuffer = await file.arrayBuffer();
  const htmlContent = formData.get('html') as string | null;

    // Generate a unique resume ID so we never overwrite previous files
    const resumeId = randomUUID();
    const storagePath = `${userId}/resumes/${resumeId}.pdf`;

    // Upload to Supabase Storage (Private Bucket) without upsert
    const { error: uploadError } = await supabaseAdmin.storage
      .from('resumes')
      .upload(storagePath, arrayBuffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase Upload Error:', uploadError);
      try { Sentry.captureException(uploadError); await Sentry.flush(2000); } catch {}
      throw new Error('Upload failed');
    }

    // Record this resume in the database so it can be linked to payments later
    const { error: dbError, data: resumeRow } = await supabaseAdmin
      .from('resumes')
      .insert({
        id: resumeId,
        user_id: userId,
        storage_path: storagePath,
        status: 'generated',
      })
      .select('id')
      .single();

    if (dbError) {
      console.error('Supabase DB Error (resumes insert):', dbError);
      try { Sentry.captureException(dbError); await Sentry.flush(2000); } catch {}
      throw new Error('Resume record creation failed');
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
          .upload(htmlPath, htmlBuffer, { contentType: 'text/html', upsert: false });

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