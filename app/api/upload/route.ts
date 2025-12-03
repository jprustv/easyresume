
import { NextRequest, NextResponse } from 'next/server';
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
      throw new Error('Resume record creation failed');
    }

    return NextResponse.json({ success: true, resumeId: resumeRow.id });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}