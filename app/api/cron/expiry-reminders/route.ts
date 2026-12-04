import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabaseAdmin } from '@/lib/supabase';
import { ResendTemplateId } from '@/lib/resendTemplates';
import { timingSafeEqual } from 'crypto';

export async function POST(req: NextRequest) {
  // Validate cron secret (timing-safe comparison)
  const authHeader = req.headers.get('authorization');
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (
    !authHeader ||
    authHeader.length !== expected.length ||
    !timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected))
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Created per request (not at import) so builds work without RESEND_API_KEY.
    const resend = new Resend(process.env.RESEND_API_KEY);
    const now = new Date();
    const threeDaysLater = new Date(now);
    threeDaysLater.setDate(threeDaysLater.getDate() + 3);

    // Find PIX subscriptions expiring within 3 days that haven't been reminded
    const { data: subs, error: queryError } = await supabaseAdmin
      .from('subscriptions')
      .select('user_id, current_period_end, plan_interval')
      .eq('payment_method', 'pix')
      .eq('status', 'active')
      .eq('reminder_sent', false)
      .lte('current_period_end', threeDaysLater.toISOString())
      .gt('current_period_end', now.toISOString());

    if (queryError) {
      console.error('Expiry reminders: query error', queryError);
      throw queryError;
    }

    if (!subs || subs.length === 0) {
      return NextResponse.json({ sent: 0 });
    }

    let sentCount = 0;

    for (const sub of subs) {
      try {
        // Get user email from auth
        const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(sub.user_id);
        if (userError || !userData?.user?.email) {
          console.error(`Expiry reminders: could not get email for user ${sub.user_id}`, userError);
          continue;
        }

        const email = userData.user.email;
        const expiresDate = new Date(sub.current_period_end).toLocaleDateString('pt-BR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });

        // Determine template based on language (PIX users are always pt, but be safe)
        const templateId = ResendTemplateId.EXPIRY_REMINDER_PT;

        await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL || 'EasyResume <noreply@easyresume.com.br>',
          to: [email],
          subject: 'Seu plano Pro está expirando | Your Pro plan is expiring',
          // Use Resend template with dynamic data
          react: undefined as any,
          html: undefined as any,
          headers: {
            'X-Resend-Template-Id': templateId,
          },
          tags: [{ name: 'type', value: 'expiry-reminder' }],
        });

        // Mark as reminded
        await supabaseAdmin
          .from('subscriptions')
          .update({ reminder_sent: true })
          .eq('user_id', sub.user_id);

        sentCount++;
      } catch (err) {
        console.error(`Expiry reminders: failed to process user ${sub.user_id}`, err);
      }
    }

    return NextResponse.json({ sent: sentCount });
  } catch (err: any) {
    console.error('Expiry reminders error:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to process expiry reminders' },
      { status: 500 },
    );
  }
}
