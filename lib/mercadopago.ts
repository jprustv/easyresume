import { MercadoPagoConfig, Payment } from 'mercadopago';

let payment: Payment | null = null;

/**
 * Created on first use rather than at import, so the app (and `next build`)
 * works without Mercado Pago credentials. Using PIX without
 * MERCADO_PAGO_ACCESS_TOKEN still fails loudly.
 */
function getPayment(): Payment {
  if (!payment) {
    const MERCADO_PAGO_ACCESS_TOKEN = process.env.MERCADO_PAGO_ACCESS_TOKEN;
    if (!MERCADO_PAGO_ACCESS_TOKEN) {
      throw new Error('MERCADO_PAGO_ACCESS_TOKEN is not set in environment variables');
    }
    payment = new Payment(new MercadoPagoConfig({ accessToken: MERCADO_PAGO_ACCESS_TOKEN }));
  }
  return payment;
}

export const mpPayment: Payment = new Proxy({} as Payment, {
  get: (_target, prop) => {
    const real = getPayment();
    const value = Reflect.get(real, prop);
    return typeof value === 'function' ? value.bind(real) : value;
  },
});
