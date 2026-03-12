import { MercadoPagoConfig, Payment } from 'mercadopago';

const MERCADO_PAGO_ACCESS_TOKEN = process.env.MERCADO_PAGO_ACCESS_TOKEN;

if (!MERCADO_PAGO_ACCESS_TOKEN) {
  throw new Error('MERCADO_PAGO_ACCESS_TOKEN is not set in environment variables');
}

const mpConfig = new MercadoPagoConfig({ accessToken: MERCADO_PAGO_ACCESS_TOKEN });

export const mpPayment = new Payment(mpConfig);
