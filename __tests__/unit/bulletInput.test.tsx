/** @jest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import BulletInput from '../../components/profile-editor/BulletInput';

describe('BulletInput', () => {
  test('clicking a suggestion adds it and removes the suggestion from visible list', () => {
    const onChange = jest.fn();
    render(<BulletInput value={[]} onChange={onChange} examples={['one', 'two']} />);

    const suggestion = screen.getByText('one');
    fireEvent.click(suggestion);

    // onChange should be called with the new item added
    expect(onChange).toHaveBeenCalledWith(['one']);

    // The suggestion button should no longer be present (the bullet itself may exist)
    expect(screen.queryByRole('button', { name: 'one' })).toBeNull();
  });

  test('Add button prepends typed text to the list', () => {
    const onChange = jest.fn();
    render(<BulletInput value={['existing']} onChange={onChange} examples={[]} placeholder="Add something" />);

    const input = screen.getByPlaceholderText('Add something') as HTMLInputElement;
    const addButton = screen.getByText('Add');

    fireEvent.change(input, { target: { value: 'new item' } });
    fireEvent.click(addButton);

    // onChange should be called with new item prepended
    expect(onChange).toHaveBeenCalledWith(['new item', 'existing']);
  });

  test('pasting multiple lines splits into separate bullets by default', () => {
    const onChange = jest.fn();
    render(<BulletInput value={[]} onChange={onChange} examples={[]} placeholder="Add something" />);
    const input = screen.getByPlaceholderText('Add something') as HTMLInputElement;
    // Simulate paste event with multiple lines
    fireEvent.paste(input, { clipboardData: { getData: () => 'line1\nline2' } as any });
    // Should add both lines as separate bullets (in order)
    expect(onChange).toHaveBeenCalledWith(['line1', 'line2']);
  });

  test('pasting multiple lines with pasteAsSingle adds a single bullet', () => {
    const onChange = jest.fn();
    render(<BulletInput value={[]} onChange={onChange} examples={[]} placeholder="Add something" pasteAsSingle={true} />);
    const input = screen.getByPlaceholderText('Add something') as HTMLInputElement;
    fireEvent.paste(input, { clipboardData: { getData: () => 'first line\nsecond line' } as any });
    expect(onChange).toHaveBeenCalledWith(['first line\nsecond line']);
  });

  test('suggestion is not shown when a matching bullet already exists', () => {
    const onChange = jest.fn();
    render(<BulletInput value={['one']} onChange={onChange} examples={['one', 'two']} />);

    // The suggestion 'one' should not be present because a bullet with that
    // text already exists in the items (component filters it on mount).
    const suggestionButtons = screen.queryAllByText('one').filter((el) => el.getAttribute('role') === 'button');
    expect(suggestionButtons.length).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('when parent adds a bullet that matches a suggestion, the suggestion is removed', () => {
    const onChange = jest.fn();
    const { rerender } = render(<BulletInput value={['existing']} onChange={onChange} examples={['suggested', 'other']} />);

    // Initially the suggestion should be present
    expect(screen.getByText('suggested')).toBeDefined();

    // Simulate parent adding the suggested bullet (e.g., system action)
    rerender(<BulletInput value={['existing', 'suggested']} onChange={onChange} examples={['suggested', 'other']} />);

    // The suggestion should be removed from visible suggestions
    const suggestionButtons = screen.queryAllByText('suggested').filter((el) => el.getAttribute('role') === 'button');
    expect(suggestionButtons.length).toBe(0);
  });
});
