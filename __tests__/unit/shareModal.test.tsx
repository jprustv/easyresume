/** @jest-environment jsdom */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
  }),
}));

// Mock clipboard
const writeText = jest.fn().mockResolvedValue(undefined);
Object.assign(navigator, { clipboard: { writeText } });

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

import ShareModal from '../../components/ShareModal';

// ── Tests ────────────────────────────────────────────────────────────────────

describe('ShareModal', () => {
  const baseProps = {
    open: true,
    onClose: jest.fn(),
    resumeId: 'r1',
    resumeName: 'My Resume',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls POST /api/resumes/[id]/share on open and displays URL', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ shareToken: 'abc123', shareUrl: '/r/abc123' }),
    });

    render(<ShareModal {...baseProps} />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/resumes/r1/share', { method: 'POST' });
    });

    await waitFor(() => {
      const input = screen.getByDisplayValue(/\/r\/abc123/);
      expect(input).toBeInTheDocument();
    });
  });

  it('shows existing URL without API call when token is provided', () => {
    render(
      <ShareModal
        {...baseProps}
        initialShareToken="existing-token"
        initialShareEnabled={true}
      />,
    );

    expect(mockFetch).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue(/\/r\/existing-token/)).toBeInTheDocument();
  });

  it('copies URL to clipboard and shows confirmation', async () => {
    render(
      <ShareModal
        {...baseProps}
        initialShareToken="copy-test"
        initialShareEnabled={true}
      />,
    );

    const copyButton = screen.getByText('share.copyLink');
    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('/r/copy-test'));
    });

    await waitFor(() => {
      expect(screen.getByText('share.copied')).toBeInTheDocument();
    });
  });

  it('calls DELETE on stop sharing and updates UI', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    const onShareDisabled = jest.fn();

    render(
      <ShareModal
        {...baseProps}
        initialShareToken="stop-test"
        initialShareEnabled={true}
        onShareDisabled={onShareDisabled}
      />,
    );

    const stopButton = screen.getByText('share.stopSharing');
    fireEvent.click(stopButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/resumes/r1/share', { method: 'DELETE' });
    });

    await waitFor(() => {
      expect(screen.getByText('share.stopConfirm')).toBeInTheDocument();
    });

    expect(onShareDisabled).toHaveBeenCalled();
  });

  it('returns null when closed', () => {
    const { container } = render(<ShareModal {...baseProps} open={false} />);
    expect(container.innerHTML).toBe('');
  });
});
