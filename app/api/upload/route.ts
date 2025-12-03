
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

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

    // Upload to Supabase Storage (Private Bucket)
    // Path: {userId}/final.pdf
    // Fix: Use arrayBuffer directly as Buffer is not available globally in some environments
    const { error } = await supabaseAdmin.storage
      .from('resumes')
      .upload(`${userId}/${type}.pdf`, arrayBuffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (error) {
      console.error('Supabase Upload Error:', error);
      throw new Error('Upload failed');
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}