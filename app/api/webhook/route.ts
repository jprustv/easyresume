
import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase';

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
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as any;
    const userId = session.metadata?.userId;
    const resumeId = session.metadata?.resumeId as string | undefined;

    if (userId && resumeId) {
      // Mark payment and link it to the specific resume
      const { error } = await supabaseAdmin
        .from('payments')
        .insert({ user_id: userId, has_paid: true, created_at: new Date(), resume_id: resumeId });

      if (error) {
        console.error('Database update failed:', error);
        return NextResponse.json({ error: 'DB Update Failed' }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ received: true });
}
