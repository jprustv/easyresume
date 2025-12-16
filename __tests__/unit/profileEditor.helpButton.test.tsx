/** @jest-environment jsdom */

import React from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { INITIAL_PROFILE_DATA } from '../../types';

test('Help me button loads curated suggestions when available', async () => {
  const emptyExp = { title: '', company: '', duration: '', bullets: [] };
  const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Software Engineer', experience: [ emptyExp ] };

  render(
    <LanguageProvider initialLanguage="en">
      <ProfileEditor data={data} onChange={() => {}} initialStep={1} />
    </LanguageProvider>
  );

  const titleInputs = screen.getAllByPlaceholderText('Title');
  const card = titleInputs[0].closest('.p-4');
  if (!card) throw new Error('card not found');

  const helpButton = within(card as HTMLElement).getByRole('button', { name: /help me describe this role/i });
  fireEvent.click(helpButton);

  // Curated suggestions should appear (from ROLE_EXAMPLE_BULLETS)
  const e1 = 'Built and maintained REST APIs using Node.js';
  await within(card as HTMLElement).findByText(e1);
});

test('Help me button falls back to AI when no curated suggestions', async () => {
  const mod = require('../../lib/exampleBulletsClient');
  jest.spyOn(mod, 'fetchExampleBulletsClient').mockImplementation(async () => ['AI1', 'AI2']);

  const emptyExp = { title: '', company: '', duration: '', bullets: [] };
  const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Unknown Role X', experience: [ emptyExp ] };

  render(
    <LanguageProvider initialLanguage="en">
      <ProfileEditor data={data} onChange={() => {}} initialStep={1} />
    </LanguageProvider>
  );

  const titleInputs = screen.getAllByPlaceholderText('Title');
  const card = titleInputs[0].closest('.p-4');
  if (!card) throw new Error('card not found');

  const helpButton = within(card as HTMLElement).getByRole('button', { name: /help me describe this role/i });
  fireEvent.click(helpButton);

  // AI-provided suggestions should appear
  await within(card as HTMLElement).findByText('AI1');

  (mod.fetchExampleBulletsClient as any).mockRestore?.();
});

test('Help me button hidden when experience already has bullets', async () => {
  const nonEmptyExp = { title: '', company: '', duration: '', bullets: ['Did something'] };
  const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Software Engineer', experience: [ nonEmptyExp ] };

  render(
    <LanguageProvider initialLanguage="en">
      <ProfileEditor data={data} onChange={() => {}} initialStep={1} />
    </LanguageProvider>
  );

  const titleInputs = screen.getAllByPlaceholderText('Title');
  const card = titleInputs[0].closest('.p-4');
  if (!card) throw new Error('card not found');

  const helpButton = within(card as HTMLElement).queryByRole('button', { name: /help me describe this role/i });
  expect(helpButton).toBeNull();
});

test('Try Again appears only when there was an error loading suggestions', async () => {
  const mod = require('../../lib/exampleBulletsClient');
  jest.spyOn(mod, 'fetchExampleBulletsClient').mockImplementation(async () => { throw new Error('boom'); });

  const emptyExp = { title: '', company: '', duration: '', bullets: [] };
  const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Unknown Role Y', experience: [ emptyExp ] };

  render(
    <LanguageProvider initialLanguage="en">
      <ProfileEditor data={data} onChange={() => {}} initialStep={1} />
    </LanguageProvider>
  );

  const titleInputs = screen.getAllByPlaceholderText('Title');
  const card = titleInputs[0].closest('.p-4');
  if (!card) throw new Error('card not found');

  const helpButton = within(card as HTMLElement).getByRole('button', { name: /help me describe this role/i });
  fireEvent.click(helpButton);

  // Since the fetch threw, Try Again should appear
  const tryAgain = await within(card as HTMLElement).findByText(/Try again/i);
  expect(tryAgain).toBeTruthy();

  (mod.fetchExampleBulletsClient as any).mockRestore?.();
});