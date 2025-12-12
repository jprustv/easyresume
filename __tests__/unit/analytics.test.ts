import { trackEvent, trackConversion } from '../../lib/analytics';

describe('analytics helper', () => {
  const originalWindow = global.window as any;

  afterEach(() => {
    // Reset any mocks or properties we changed
    (global as any).window = originalWindow;
  });

  it('calls window.gtag when available', () => {
    const fakeGtag = jest.fn();
    const fakeWindow: any = { gtag: fakeGtag };
    (global as any).window = fakeWindow;

    trackEvent('test_event', { foo: 'bar' });
    expect(fakeGtag).toHaveBeenCalledWith('event', 'test_event', { foo: 'bar' });
  });

  it('falls back to dataLayer when gtag not available', () => {
    const pushMock = jest.fn();
    const fakeWindow: any = { dataLayer: { push: pushMock } };
    (global as any).window = fakeWindow;

    trackEvent('fallback_event', { x: 1 });
    expect(pushMock).toHaveBeenCalledWith({ event: 'fallback_event', x: 1 });
  });

  it('calls gtag conversion for trackConversion', () => {
    const fakeGtag = jest.fn();
    const fakeWindow: any = { gtag: fakeGtag };
    (global as any).window = fakeWindow;

    trackConversion({ send_to: 'XY/ABC', value: 9.99, currency: 'USD' });
    expect(fakeGtag).toHaveBeenCalledWith('event', 'conversion', { send_to: 'XY/ABC', value: 9.99, currency: 'USD' });
  });
});
