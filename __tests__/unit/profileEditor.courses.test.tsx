/** @jest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { INITIAL_PROFILE_DATA } from '../../types';

describe('ProfileEditor courses section', () => {
  test('can add and edit a course', () => {
    const onChange = jest.fn();
    render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={{ ...INITIAL_PROFILE_DATA }} onChange={onChange} initialStep={2} />
      </LanguageProvider>
    );

    const coursesHeading = screen.getByText('Courses');
    const container = coursesHeading.closest('div');
    // Find the Add button in the same section
    const addButton = within(container as HTMLElement).getByText('Add');
    fireEvent.click(addButton);

    // onChange should have been called with courses array length 1
    expect(onChange).toHaveBeenCalled();
    const lastCallArg = (onChange.mock.calls[onChange.mock.calls.length - 1][0]);
    expect(lastCallArg.courses).toHaveLength(1);

    // Simulate the parent updating props with the new data returned via onChange
    const { rerender } = render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={lastCallArg} onChange={onChange} initialStep={2} />
      </LanguageProvider>
    );

    // Now the course inputs should be visible and editable
    const nameInput = screen.getByPlaceholderText('Course name') as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: 'Advanced AI' } });

    // onChange should be called again with updated course name
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(lastCall.courses[0].name).toBe('Advanced AI');
  });
});

test('allows editing age and calls onChange with numeric value', () => {
  const onChange = jest.fn();
  render(
    <LanguageProvider initialLanguage="en">
      <ProfileEditor data={{ ...INITIAL_PROFILE_DATA, age: 35 }} onChange={onChange} initialStep={0} />
    </LanguageProvider>
  );

  const ageInput = screen.getByLabelText('Age') as HTMLInputElement;
  expect(ageInput.value).toBe('35');

  fireEvent.change(ageInput, { target: { value: '36' } });

  // onChange should have been called and the last call's data should include age: 36
  expect(onChange).toHaveBeenCalled();
  const lastCallArg = onChange.mock.calls[onChange.mock.calls.length - 1][0];
  expect(lastCallArg.age).toBe(36);
});

test('pasting into Facts about me adds the whole paste as one bullet', () => {
  const onChange = jest.fn();
  render(
    <LanguageProvider initialLanguage="en">
      <ProfileEditor data={{ ...INITIAL_PROFILE_DATA }} onChange={onChange} initialStep={0} />
    </LanguageProvider>
  );

  const input = screen.getByPlaceholderText('Add a short fact or result') as HTMLInputElement;
  fireEvent.paste(input, { clipboardData: { getData: () => 'Whole pasted paragraph\nwith a newline' } as any });

  expect(onChange).toHaveBeenCalled();
  const last = onChange.mock.calls[onChange.mock.calls.length - 1][0];
  expect(Array.isArray(last.aboutBullets)).toBe(true);
  expect(last.aboutBullets[0]).toBe('Whole pasted paragraph\nwith a newline');
});
