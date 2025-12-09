
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';

export async function POST(req: NextRequest) {
  try {
    const { userId, resumeId, language } = await req.json();

    if (!userId || !resumeId) {
      return NextResponse.json({ error: 'User ID and resume ID required' }, { status: 400 });
    }

    // Determine price based on language
    // Default to USD ($4.99)
    let priceId = process.env.STRIPE_PRICE_ID_USD;
    
    // If Portuguese, use BRL (R$ 24.99)
    if (language === 'pt') {
      priceId = process.env.STRIPE_PRICE_ID_BRL;
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'payment',
  success_url: `${process.env.NEXT_PUBLIC_APP_URL}/?payment_success=true&session_id={CHECKOUT_SESSION_ID}&userId=${userId}&resumeId=${resumeId}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/?canceled=true`,
      metadata: {
        userId,
        resumeId,
        language: language ?? 'en',
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('Stripe Checkout Error:', error);
    return NextResponse.json({ error: 'Checkout creation failed' }, { status: 500 });
  }
}
