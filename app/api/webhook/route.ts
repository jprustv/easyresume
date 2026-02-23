
import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase';
import { Resend } from 'resend';
import { getResendTemplateIdByLanguage } from '@/lib/resendTemplates';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = (await headers()).get('Stripe-Signature') as string;

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    try { Sentry.captureException(err); await Sentry.flush(2000); } catch {}
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as any;
    const userId = session.metadata?.userId;
    const resumeId = session.metadata?.resumeId as string | undefined;
    const language = session.metadata?.language as string | undefined;
    const customerEmail = session.customer_details?.email || session.customer_email;

    if (userId && resumeId) {
      // Mark payment and link it to the specific resume
      const { error } = await supabaseAdmin
        .from('payments')
        .upsert({ 
          user_id: userId, 
          has_paid: true, 
          created_at: new Date(), 
          resume_id: resumeId,
          email: customerEmail 
        }, { onConflict: 'resume_id' });

      if (error) {
        console.error('Database update failed:', error);
        try { Sentry.captureException(error); await Sentry.flush(2000); } catch {}
        return NextResponse.json({ error: 'DB Update Failed' }, { status: 500 });
      }

      // Mark the resume itself as paid so the dashboard can show a download action
      const { error: statusError } = await supabaseAdmin
        .from('resumes')
        .update({ status: 'paid' })
        .eq('id', resumeId);
      if (statusError) {
        console.error('Failed to update resume status to paid:', statusError);
        try { Sentry.captureException(statusError); await Sentry.flush(2000); } catch {}
      }

      // Send Email Notification via Resend
      if (customerEmail) {
        const downloadUrl = `${process.env.NEXT_PUBLIC_APP_URL}/?payment_success=true&resumeId=${resumeId}`;
        try {
          const templateId = getResendTemplateIdByLanguage(language);
          
          await resend.emails.send({
            from: 'EasyResume <no-reply@easyresume.app>',
            to: customerEmail,
            // @ts-ignore - Resend types might not be fully up to date with template support in all versions
            template: {
              id: templateId,
              variables: {
                DOWNLOAD_URL: downloadUrl
              }
            } ,
          });
        } catch (emailErr) {
          console.error('Error sending email:', emailErr);
          try { Sentry.captureException(emailErr); await Sentry.flush(2000); } catch {}
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
