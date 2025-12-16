/** @jest-environment jsdom */

import React from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';
import ProfileEditor from '../../components/ProfileEditor';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { INITIAL_PROFILE_DATA } from '../../types';

describe('ProfileEditor suggestions allocation', () => {
  test('allocates up to 2 curated suggestions per experience sequentially', async () => {
    // Use curated suggestions for 'Software Engineer' (comes from ROLE_EXAMPLE_BULLETS)
    const emptyExp = { title: '', company: '', duration: '', bullets: [] };
    const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Software Engineer', experience: [ emptyExp, emptyExp, emptyExp, emptyExp ] };

    render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={data} onChange={() => {}} initialStep={1} />
      </LanguageProvider>
    );

    // There should be four experience sections; find title inputs and use them to scope
    const titleInputs = screen.getAllByPlaceholderText('Title');
    expect(titleInputs).toHaveLength(4);

    // ROLE_EXAMPLE_BULLETS['software engineer'] = [E1, E2, E3]
    const E1 = 'Built and maintained REST APIs using Node.js';
    const E2 = 'Reduced latency by 30% through query optimization';
    const E3 = 'Led migration to microservices on AWS';

    // Wait for first two to appear in the first card and the next to appear in second card
    const card0 = titleInputs[0].closest('.p-4');
    const card1 = titleInputs[1].closest('.p-4');
    if (!card0 || !card1) throw new Error('Unable to locate experience card container');

    await within(card0 as HTMLElement).findByText(E1);
    await within(card0 as HTMLElement).findByText(E2);
    await within(card1 as HTMLElement).findByText(E3);

    // Ensure the later cards don't show these suggestions
    const card2 = titleInputs[2].closest('.p-4');
    const card3 = titleInputs[3].closest('.p-4');
    if (!card2 || !card3) throw new Error('Unable to locate experience card container');
    expect(within(card2 as HTMLElement).queryByText(E1)).toBeNull();
    expect(within(card3 as HTMLElement).queryByText(E1)).toBeNull();
  });

  test('allocates curated role-based suggestions across experiences when no cache', async () => {
    // ROLE_EXAMPLE_BULLETS for 'software engineer' has 3 items
    const emptyExp = { title: '', company: '', duration: '', bullets: [] };
    const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Software Engineer', experience: [ emptyExp, emptyExp, emptyExp, emptyExp ] };

    render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={data} onChange={() => {}} initialStep={1} />
      </LanguageProvider>
    );

    const titleInputs = screen.getAllByPlaceholderText('Title');
    expect(titleInputs).toHaveLength(4);

    // ROLE_EXAMPLE_BULLETS['software engineer'] = [E1, E2, E3]
    const E1 = 'Built and maintained REST APIs using Node.js';
    const E2 = 'Reduced latency by 30% through query optimization';
    const E3 = 'Led migration to microservices on AWS';

    // Wait for suggestions to appear in the expected cards
    const card0 = titleInputs[0].closest('.p-4');
    const card1 = titleInputs[1].closest('.p-4');
    if (!card0 || !card1) throw new Error('Unable to locate experience card container');

    await within(card0 as HTMLElement).findByText(E1);
    await within(card0 as HTMLElement).findByText(E2);
    await within(card1 as HTMLElement).findByText(E3);

    // Ensure the later cards don't show these suggestions
    const card2 = titleInputs[2].closest('.p-4');
    const card3 = titleInputs[3].closest('.p-4');
    if (!card2 || !card3) throw new Error('Unable to locate experience card container');
    expect(within(card2 as HTMLElement).queryByText(E1)).toBeNull();
    expect(within(card3 as HTMLElement).queryByText(E1)).toBeNull();
  });

  test('detaches applied experience bullets from shared suggestions so future cache changes don\'t overwrite them', async () => {
    // Start with curated suggestions available
    const emptyExp = { title: '', company: '', duration: '', bullets: [] };
    const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'Software Engineer', experience: [ emptyExp, emptyExp, emptyExp, emptyExp ] };

    render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={data} onChange={() => {}} initialStep={1} />
      </LanguageProvider>
    );

    const titleInputs = screen.getAllByPlaceholderText('Title');
    expect(titleInputs).toHaveLength(4);

    // Apply the first two curated suggestions to experience 0 (simulate user accepting them)
    const E1 = 'Built and maintained REST APIs using Node.js';
    const E2 = 'Reduced latency by 30% through query optimization';

    // Re-render with experience 0 having bullets already set
    const dataWithApplied = { ...data, experience: [ { bullets: [E1, E2] }, {}, {}, {} ] };
    render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={dataWithApplied} onChange={() => {}} initialStep={1} />
      </LanguageProvider>
    );

    // Now simulate a cache change (e.g., a later generation that would normally overwrite shared suggestions)
    localStorage.setItem('exampleBulletsCache', JSON.stringify({ 'software engineer': ['NEW1','NEW2','NEW3','NEW4'] }));

    // Re-mount (simulate navigation or remount) with same applied bullets present
    // Ensure we unmount the previous render so the hydration effect runs again.
    const { unmount } = render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={dataWithApplied} onChange={() => {}} initialStep={1} />
      </LanguageProvider>
    );
    unmount();
    render(
      <LanguageProvider initialLanguage="en">
        <ProfileEditor data={dataWithApplied} onChange={() => {}} initialStep={1} />
      </LanguageProvider>
    );

    const titleInputs2 = screen.getAllByPlaceholderText('Title');
    const container0 = titleInputs2[0].closest('.p-4');
    if (!container0) throw new Error('Unable to locate experience card container');

    // The applied bullets should still be present in experience 0
    await within(container0 as HTMLElement).findByText(E1);
    await within(container0 as HTMLElement).findByText(E2);

    // Ensure the applied bullets are not duplicated elsewhere and that the
    // next experience does not include the already-applied bullets.
    const container1 = titleInputs2[1].closest('.p-4');
    if (!container1) throw new Error('Unable to locate experience card container');

    // Wait for the curated suggestion in container1 that should still be present
    await within(container1 as HTMLElement).findByText('Led migration to microservices on AWS');

    expect(within(container1 as HTMLElement).queryByText(E1)).toBeNull();
    expect(within(container1 as HTMLElement).queryByText(E2)).toBeNull();
  });

  test('clicking a suggestion marks it used and removes it from other experiences', async () => {
    // Mock AI client to return known bullets when called
    const mod = require('../../lib/exampleBulletsClient');
    jest.spyOn(mod, 'fetchExampleBulletsClient').mockImplementation(async () => ['B1','B2','B3','B4']);

    const data = { ...INITIAL_PROFILE_DATA, targetJobTitle: 'X', experience: [ {}, {} ] };

    const Wrapper: React.FC<{ initialData: any }> = ({ initialData }) => {
      const [d, setD] = React.useState(initialData);
      return (
        <LanguageProvider initialLanguage="en">
          <ProfileEditor data={d} onChange={setD} initialStep={1} />
        </LanguageProvider>
      );
    };

    render(<Wrapper initialData={data} />);

    const titleInputs = screen.getAllByPlaceholderText('Title');
    expect(titleInputs).toHaveLength(2);

    const container0 = titleInputs[0].closest('.p-4');
    const container1 = titleInputs[1].closest('.p-4');
    if (!container0 || !container1) throw new Error('Unable to locate experience card container');

    // Wait for suggestions to appear in first card
    await within(container0 as HTMLElement).findByText('B1');

    // Click the first suggestion in the first experience
    const sug = within(container0 as HTMLElement).getByText('B1');
    fireEvent.click(sug);

    // B1 should now appear as a bullet in the first experience
    await within(container0 as HTMLElement).findByText('B1');

    // B1 should not be shown in the second experience as a suggestion
    expect(within(container1 as HTMLElement).queryByText('B1')).toBeNull();
  });
});
