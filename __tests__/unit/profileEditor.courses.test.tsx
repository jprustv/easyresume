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
