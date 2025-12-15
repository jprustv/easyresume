/** @jest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { ProfileData } from '../../types';
import { LanguageProvider } from '../../contexts/LanguageContext';

describe('ProfileEditor change guard', () => {
  const base: ProfileData = {
    fullName: 'Alice',
    email: '',
    phone: '',
    location: '',
    age: undefined,
    linkedinUrl: '',
    portfolioUrl: '',
    role: '',
    targetJobTitle: '',
    about: '',
    aboutBullets: [],
    experience: [],
    education: [],
    certifications: [],
    courses: [],
    skills: [],
    languages: [],
    avatarUrl: '',
  };

  it('does not call onChange when a field is set to the same value', () => {
    const onChange = jest.fn();
    render(<LanguageProvider><ProfileEditor data={base} onChange={onChange} /></LanguageProvider>);

    const nameInput = screen.getByDisplayValue('Alice') as HTMLInputElement;
    // fire change to same value
    fireEvent.change(nameInput, { target: { value: 'Alice' } });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('calls onChange when a field value changes', () => {
    const onChange = jest.fn();
    render(<LanguageProvider><ProfileEditor data={base} onChange={onChange} /></LanguageProvider>);

    const nameInput = screen.getByDisplayValue('Alice') as HTMLInputElement;
    // change to a new value
    fireEvent.change(nameInput, { target: { value: 'Bob' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    const arg = onChange.mock.calls[0][0];
    expect(arg.fullName).toBe('Bob');
  });
});
