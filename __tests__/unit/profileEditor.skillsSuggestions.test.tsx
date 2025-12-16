/** @jest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { ProfileData } from '../../types';
import { LanguageProvider } from '../../contexts/LanguageContext';

function Wrapper({ initial }: { initial: ProfileData }) {
  const [data, setData] = React.useState<ProfileData>(initial);
  return <LanguageProvider><ProfileEditor data={data} onChange={(d) => setData(d)} /></LanguageProvider>;
}

describe('ProfileEditor skills suggestions', () => {
  test('suggested skill is removed when clicked and added to skills', async () => {
    const initial: ProfileData = {
      fullName: 'Test',
      email: '',
      phone: '',
      location: '',
      age: undefined,
      linkedinUrl: '',
      portfolioUrl: '',
      role: '',
      targetJobTitle: 'Software Engineer',
      aboutBullets: [],
      skills: [],
      experience: [],
      education: [],
      certifications: [],
      courses: [],
      languages: [],
      avatarUrl: '',
    } as unknown as ProfileData;

    render(<Wrapper initial={initial} />);

    // Suggested skills should include 'JavaScript' for Software Engineer
    const suggestion = await screen.findByText('JavaScript');
    expect(suggestion).toBeTruthy();

    // Click the suggestion
    fireEvent.click(suggestion);

    // It should be added to the skills list and removed from suggestions
    expect(await screen.queryByText('JavaScript')).toBeNull();
    // Also the skill input should show the new skill
    expect(await screen.findByDisplayValue('JavaScript')).toBeTruthy();
  });
});