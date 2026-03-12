import { NextRequest, NextResponse } from 'next/server';
import { getServerUser } from '@/lib/getServerUser';
import { mpPayment } from '@/lib/mercadopago';

/**
 * Map Mercado Pago payment status to simplified status for the frontend.
 */
function mapStatus(mpStatus: string): 'pending' | 'approved' | 'expired' | 'rejected' {
  switch (mpStatus) {
    case 'approved':
      return 'approved';
    case 'rejected':
    case 'refunded':
    case 'charged_back':
      return 'rejected';
    case 'cancelled':
      return 'expired';
    default:
      // pending, in_process, authorized, in_mediation
      return 'pending';
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ chargeId: string }> },
) {
  try {
    const { user, error: authError } = await getServerUser();
    if (!user) {
      return NextResponse.json({ error: authError || 'Not authenticated' }, { status: 401 });
    }

    const { chargeId } = await params;
    const paymentId = parseInt(chargeId, 10);
    if (isNaN(paymentId)) {
      return NextResponse.json({ error: 'Invalid charge ID' }, { status: 400 });
    }

    const payment = await mpPayment.get({ id: paymentId });
    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    return NextResponse.json({
      status: mapStatus(payment.status ?? 'pending'),
    });
  } catch (err: any) {
    console.error('PIX status error:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to check payment status' },
      { status: 500 },
    );
  }
}
