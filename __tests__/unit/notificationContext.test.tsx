/** @jest-environment jsdom */

import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { NotificationProvider, useNotification } from '../../contexts/NotificationContext';

// --------------- Test consumer ---------------

function TestConsumer() {
  const { showError, showInfo, showSuccess } = useNotification();
  return (
    <div>
      <button onClick={() => showError('Error msg')}>fire-error</button>
      <button onClick={() => showInfo('Info msg')}>fire-info</button>
      <button onClick={() => showSuccess('Success msg')}>fire-success</button>
    </div>
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  // Ensure crypto.randomUUID is available in JSDOM
  if (!globalThis.crypto?.randomUUID) {
    Object.defineProperty(globalThis, 'crypto', {
      value: {
        ...globalThis.crypto,
        randomUUID: () => `uuid-${Math.random().toString(36).slice(2)}`,
      },
      configurable: true,
    });
  }
});

afterEach(() => {
  jest.useRealTimers();
});

// ======================================================================
// TESTS
// ======================================================================

describe('NotificationProvider', () => {
  it('renders children without notifications initially', () => {
    render(
      <NotificationProvider>
        <span data-testid="child">hello</span>
      </NotificationProvider>
    );

    expect(screen.getByTestId('child').textContent).toBe('hello');
    // The live region exists but has no notification items
    const liveRegion = document.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeTruthy();
    expect(liveRegion!.children.length).toBe(0);
  });

  it('shows an error notification with red styling', () => {
    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>
    );

    act(() => {
      screen.getByText('fire-error').click();
    });

    const notification = screen.getByText('Error msg');
    expect(notification).toBeTruthy();
    expect(notification.className).toContain('bg-red-600');
  });

  it('shows an info notification with gray styling', () => {
    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>
    );

    act(() => {
      screen.getByText('fire-info').click();
    });

    const notification = screen.getByText('Info msg');
    expect(notification).toBeTruthy();
    expect(notification.className).toContain('bg-gray-800');
  });

  it('shows a success notification with green styling', () => {
    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>
    );

    act(() => {
      screen.getByText('fire-success').click();
    });

    const notification = screen.getByText('Success msg');
    expect(notification).toBeTruthy();
    expect(notification.className).toContain('bg-emerald-500');
  });

  it('auto-dismisses notification after 6 seconds', () => {
    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>
    );

    act(() => {
      screen.getByText('fire-info').click();
    });

    expect(screen.getByText('Info msg')).toBeTruthy();

    // Advance past the 6s auto-dismiss timeout
    act(() => {
      jest.advanceTimersByTime(6100);
    });

    expect(screen.queryByText('Info msg')).toBeNull();
  });

  it('can show multiple notifications simultaneously', () => {
    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>
    );

    act(() => {
      screen.getByText('fire-error').click();
      screen.getByText('fire-success').click();
    });

    expect(screen.getByText('Error msg')).toBeTruthy();
    expect(screen.getByText('Success msg')).toBeTruthy();
  });

  it('removes only the timed-out notification, leaving others', () => {
    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>
    );

    act(() => {
      screen.getByText('fire-error').click();
    });

    // Wait 3 seconds, then fire another
    act(() => {
      jest.advanceTimersByTime(3000);
    });

    act(() => {
      screen.getByText('fire-success').click();
    });

    // Both should be visible
    expect(screen.getByText('Error msg')).toBeTruthy();
    expect(screen.getByText('Success msg')).toBeTruthy();

    // Advance another 3.1s — only the first should auto-dismiss (total 6.1s)
    act(() => {
      jest.advanceTimersByTime(3100);
    });

    expect(screen.queryByText('Error msg')).toBeNull();
    expect(screen.getByText('Success msg')).toBeTruthy();
  });

  it('renders notifications inside an aria-live polite region', () => {
    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>
    );

    act(() => {
      screen.getByText('fire-info').click();
    });

    const liveRegion = document.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeTruthy();
    expect(liveRegion!.children.length).toBe(1);
  });
});

describe('useNotification', () => {
  it('throws when used outside NotificationProvider', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation();

    expect(() => {
      render(<TestConsumer />);
    }).toThrow('useNotification must be used within NotificationProvider');

    errorSpy.mockRestore();
  });
});
