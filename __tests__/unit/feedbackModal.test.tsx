/** @jest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import FeedbackModal from '../../components/FeedbackModal';

// --------------- Mocks ---------------

// Mock LanguageContext — return keys as-is for predictable assertions
jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: jest.fn(),
    t: (key: string) => key,
  }),
}));

// Mock analytics
jest.mock('../../lib/analytics', () => ({
  __esModule: true,
  default: { trackEvent: jest.fn() },
}));

// Mock lucide-react icons to simple elements
jest.mock('lucide-react', () => ({
  X: (props: any) => <span data-testid="x-icon" {...props} />,
  Star: (props: any) => <span data-testid="star-icon" {...props} />,
}));

// Track fetch calls
let fetchMock: jest.SpyInstance;

beforeEach(() => {
  // JSDOM doesn't provide fetch — define a stub so jest.spyOn can wrap it
  if (!globalThis.fetch) (globalThis as any).fetch = () => Promise.resolve();

  fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    text: async () => 'ok',
  } as Response);
  jest.useFakeTimers();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

// ======================================================================
// TESTS
// ======================================================================

describe('FeedbackModal', () => {
  const defaultProps = {
    visible: true,
    onClose: jest.fn(),
    resumeId: 'resume-123',
    userId: 'user-456',
  };

  it('renders nothing when visible is false', () => {
    const { container } = render(
      <FeedbackModal {...defaultProps} visible={false} />
    );
    expect(container.innerHTML).toBe('');
  });

  it('renders the modal when visible is true', () => {
    render(<FeedbackModal {...defaultProps} />);
    // Title translation key
    expect(screen.getByText('feedback.title')).toBeTruthy();
    // Star rating buttons (5 stars)
    const stars = screen.getAllByRole('radio');
    expect(stars.length).toBe(5);
  });

  it('renders 5 star buttons with correct aria-labels', () => {
    render(<FeedbackModal {...defaultProps} />);
    expect(screen.getByLabelText('1 star')).toBeTruthy();
    expect(screen.getByLabelText('2 stars')).toBeTruthy();
    expect(screen.getByLabelText('3 stars')).toBeTruthy();
    expect(screen.getByLabelText('4 stars')).toBeTruthy();
    expect(screen.getByLabelText('5 stars')).toBeTruthy();
  });

  it('submit button is disabled until a rating is selected', () => {
    render(<FeedbackModal {...defaultProps} />);
    const submitBtn = screen.getByText('feedback.submit') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
  });

  it('submit button becomes enabled after selecting a rating', () => {
    render(<FeedbackModal {...defaultProps} />);
    const star3 = screen.getByLabelText('3 stars');
    fireEvent.click(star3);
    const submitBtn = screen.getByText('feedback.submit') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);
  });

  it('calls fetch with correct payload on submit', async () => {
    render(<FeedbackModal {...defaultProps} />);

    // Select rating
    fireEvent.click(screen.getByLabelText('4 stars'));

    // Type comment
    const textarea = screen.getByPlaceholderText('feedback.commentPlaceholder');
    fireEvent.change(textarea, { target: { value: 'Great tool!' } });

    // Submit
    await act(async () => {
      fireEvent.click(screen.getByText('feedback.submit'));
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/submit-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeId: 'resume-123',
        userId: 'user-456',
        rating: 4,
        comment: 'Great tool!',
      }),
    });
  });

  it('shows thank-you message after successful submission', async () => {
    render(<FeedbackModal {...defaultProps} />);

    fireEvent.click(screen.getByLabelText('5 stars'));
    await act(async () => {
      fireEvent.click(screen.getByText('feedback.submit'));
    });

    expect(screen.getByText('feedback.thanks')).toBeTruthy();
    expect(screen.getByText('feedback.thanksSub')).toBeTruthy();
  });

  it('calls onClose after successful submission with delay', async () => {
    const onClose = jest.fn();
    render(<FeedbackModal {...defaultProps} onClose={onClose} />);

    fireEvent.click(screen.getByLabelText('5 stars'));
    await act(async () => {
      fireEvent.click(screen.getByText('feedback.submit'));
    });

    // onClose not called immediately
    expect(onClose).not.toHaveBeenCalled();

    // Advance timer to trigger the setTimeout
    act(() => {
      jest.advanceTimersByTime(1300);
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on X button click', () => {
    const onClose = jest.fn();
    render(<FeedbackModal {...defaultProps} onClose={onClose} />);

    // The X button is the one containing the x-icon
    const closeButton = screen.getByTestId('x-icon').closest('button')!;
    fireEvent.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on skip button click', () => {
    const onClose = jest.fn();
    render(<FeedbackModal {...defaultProps} onClose={onClose} />);

    fireEvent.click(screen.getByText('feedback.skip'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when API returns non-ok response', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      text: async () => 'Server error',
    } as Response);

    const onClose = jest.fn();
    render(<FeedbackModal {...defaultProps} onClose={onClose} />);

    fireEvent.click(screen.getByLabelText('3 stars'));
    await act(async () => {
      fireEvent.click(screen.getByText('feedback.submit'));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when fetch throws a network error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const onClose = jest.fn();
    render(<FeedbackModal {...defaultProps} onClose={onClose} />);

    fireEvent.click(screen.getByLabelText('3 stars'));
    await act(async () => {
      fireEvent.click(screen.getByText('feedback.submit'));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not submit when resumeId is null', async () => {
    render(<FeedbackModal {...defaultProps} resumeId={null} />);

    fireEvent.click(screen.getByLabelText('3 stars'));
    await act(async () => {
      fireEvent.click(screen.getByText('feedback.submit'));
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
