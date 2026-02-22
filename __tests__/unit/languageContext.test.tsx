/** @jest-environment jsdom */

import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { LanguageProvider, useLanguage } from '../../contexts/LanguageContext';

// --------------- Test consumer component ---------------

function TestConsumer() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="translated">{t('hero.title')}</span>
      <button onClick={() => setLanguage('pt')}>switch-pt</button>
      <button onClick={() => setLanguage('en')}>switch-en</button>
    </div>
  );
}

// --------------- localStorage mock ---------------

let storage: Record<string, string> = {};

beforeEach(() => {
  storage = {};
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => storage[key] ?? null);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
    storage[key] = value;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

// ======================================================================
// TESTS
// ======================================================================

describe('LanguageProvider', () => {
  it('defaults to "en" when no saved language and navigator is English', () => {
    Object.defineProperty(navigator, 'language', { value: 'en-US', configurable: true });

    render(
      <LanguageProvider>
        <TestConsumer />
      </LanguageProvider>
    );

    expect(screen.getByTestId('lang').textContent).toBe('en');
  });

  it('defaults to "pt" when navigator language starts with "pt"', () => {
    Object.defineProperty(navigator, 'language', { value: 'pt-BR', configurable: true });
    // No saved value
    storage = {};

    render(
      <LanguageProvider>
        <TestConsumer />
      </LanguageProvider>
    );

    expect(screen.getByTestId('lang').textContent).toBe('pt');
  });

  it('reads saved language from localStorage', () => {
    storage['resumegen_lang'] = 'pt';

    render(
      <LanguageProvider>
        <TestConsumer />
      </LanguageProvider>
    );

    expect(screen.getByTestId('lang').textContent).toBe('pt');
  });

  it('uses initialLanguage prop when provided', () => {
    render(
      <LanguageProvider initialLanguage="pt">
        <TestConsumer />
      </LanguageProvider>
    );

    expect(screen.getByTestId('lang').textContent).toBe('pt');
  });

  it('resolves translation keys via dot-path', () => {
    render(
      <LanguageProvider initialLanguage="en">
        <TestConsumer />
      </LanguageProvider>
    );

    // hero.title should resolve to the actual English string
    const translated = screen.getByTestId('translated').textContent!;
    expect(translated).toContain('Turn your experience');
  });

  it('returns the key path when translation is missing', () => {
    function MissingKeyConsumer() {
      const { t } = useLanguage();
      return <span data-testid="missing">{t('nonexistent.deep.key')}</span>;
    }

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation();

    render(
      <LanguageProvider initialLanguage="en">
        <MissingKeyConsumer />
      </LanguageProvider>
    );

    expect(screen.getByTestId('missing').textContent).toBe('nonexistent.deep.key');
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Translation missing for key: nonexistent.deep.key')
    );
  });

  it('switches language and persists to localStorage', () => {
    render(
      <LanguageProvider initialLanguage="en">
        <TestConsumer />
      </LanguageProvider>
    );

    expect(screen.getByTestId('lang').textContent).toBe('en');

    act(() => {
      screen.getByText('switch-pt').click();
    });

    expect(screen.getByTestId('lang').textContent).toBe('pt');
    expect(storage['resumegen_lang']).toBe('pt');
  });

  it('persists initial language to localStorage on mount', () => {
    render(
      <LanguageProvider initialLanguage="en">
        <TestConsumer />
      </LanguageProvider>
    );

    // useEffect should have saved
    expect(storage['resumegen_lang']).toBe('en');
  });
});

describe('useLanguage', () => {
  it('throws when used outside LanguageProvider', () => {
    // Suppress console.error from React error boundary
    const errorSpy = jest.spyOn(console, 'error').mockImplementation();

    expect(() => {
      render(<TestConsumer />);
    }).toThrow('useLanguage must be used within a LanguageProvider');

    errorSpy.mockRestore();
  });
});
