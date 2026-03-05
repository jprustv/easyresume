import { test, expect, Page } from '@playwright/test';

/**
 * End-to-end test covering the main happy-path flow:
 *
 *   Landing page → Template selection → Start from scratch → Role modal
 *   → Wizard (Basics → Experience → Education → Skills → Final)
 *   → Generate Resume (mocked API) → Preview modal → Checkout button visible
 *
 * API calls to /api/generate-resume and /api/generate-field are intercepted
 * so that no real AI credentials are needed.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Locate an input by its preceding label text. Labels in this app don't use htmlFor. */
function fieldByLabel(page: Page, labelText: string) {
  // Find the parent <div> that contains the label, then get a visible text-like input
  return page.locator('div').filter({ has: page.locator(`label:text-is("${labelText}")`) })
    .locator('input:not([type="file"]):not([type="hidden"])').first();
}

/** Fill the Basics step (step 1) with enough data. */
async function fillBasics(page: Page) {
  await fieldByLabel(page, 'Full Name').fill('Jane Doe');
  await fieldByLabel(page, 'Email').fill('jane@example.com');
  await fieldByLabel(page, 'Phone').fill('+1 555-1234');
  await fieldByLabel(page, 'Location').fill('San Francisco, US');

  // Add 2 about-me bullets (contributes to readiness score)
  const aboutInput = page.getByPlaceholder('Add a short fact or result').first();
  await aboutInput.fill('Led a team of 8 engineers at a Series-B startup');
  await aboutInput.press('Enter');
  await aboutInput.fill('Passionate about scalable distributed systems');
  await aboutInput.press('Enter');
}

/** Advance to the next wizard step. */
async function clickNext(page: Page) {
  await page.getByRole('button', { name: 'Next' }).click();
}

/** Fill Experience step (step 2) with 2 entries and 3 bullets each. */
async function fillExperience(page: Page) {
  // Start with empty experience list — add first entry
  await page.locator('button:visible:has-text("Add")').first().click();

  await page.locator('input[placeholder="Title"]:visible').first().fill('Senior Software Engineer');
  await page.locator('input[placeholder="Company"]:visible').first().fill('Acme Corp');
  await page.locator('input[placeholder="Duration (e.g. 2020 - Present)"]:visible').first().fill('2021 - Present');

  // Add 3 bullets to the first entry
  const bulletSel = 'input[placeholder="Add a short fact or result"]:visible';
  await page.locator(bulletSel).first().fill('Built real-time data pipeline processing 5M events/day');
  await page.locator(bulletSel).first().press('Enter');
  await page.locator(bulletSel).first().fill('Reduced deployment time by 60% via CI/CD overhaul');
  await page.locator(bulletSel).first().press('Enter');
  await page.locator(bulletSel).first().fill('Mentored 4 junior engineers; 2 promoted within a year');
  await page.locator(bulletSel).first().press('Enter');

  // Add a second experience entry (prepended at top)
  await page.locator('button:visible:has-text("Add")').first().click();

  await page.locator('input[placeholder="Title"]:visible').first().fill('Software Engineer');
  await page.locator('input[placeholder="Company"]:visible').first().fill('Startup Inc');
  await page.locator('input[placeholder="Duration (e.g. 2020 - Present)"]:visible').first().fill('2018 - 2021');

  const bulletSel2 = 'input[placeholder="Add a short fact or result"]:visible';
  await page.locator(bulletSel2).first().fill('Designed microservices architecture serving 100k RPM');
  await page.locator(bulletSel2).first().press('Enter');
  await page.locator(bulletSel2).first().fill('Implemented OAuth 2.0 single sign-on across 3 products');
  await page.locator(bulletSel2).first().press('Enter');
  await page.locator(bulletSel2).first().fill('Cut AWS costs by 35% through right-sizing instances');
  await page.locator(bulletSel2).first().press('Enter');
}

/** Fill Education step (step 3) with one entry. */
async function fillEducation(page: Page) {
  // Education starts empty — add an entry first
  await page.locator('button:visible:has-text("Add")').first().click();
  await page.locator('input[placeholder="School/University"]:visible').first().fill('Stanford University');
  await page.locator('input[placeholder="Degree"]:visible').first().fill('B.S. Computer Science');
  await page.locator('input[placeholder="Year"]:visible').first().fill('2018');
}

/** Fill Skills step (step 4) with 5+ skills. */
async function fillSkills(page: Page) {
  const skills = ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS'];
  for (const skill of skills) {
    await page.locator('button:visible:has-text("Add")').first().click();
    // The last visible input inside the skills chip list is the newly-added empty one
    const inputs = page.locator('.flex.flex-wrap input:visible');
    await inputs.last().fill(skill);
  }
}

/** Fill Final step (step 5) with a language. */
async function fillFinal(page: Page) {
  await page.locator('button:visible:has-text("Add")').first().click();
  const inputs = page.locator('.flex.flex-wrap input:visible');
  await inputs.last().fill('English');
}

// ---------------------------------------------------------------------------
// Mock API response for /api/generate-resume
// ---------------------------------------------------------------------------

const MOCK_GENERATED_HTML = `
<div id="resume-root" class="modern-template">
  <h1>Jane Doe</h1>
  <p>Senior Software Engineer</p>
  <section>
    <h2>Professional Summary</h2>
    <p>Experienced engineer with expertise in distributed systems and team leadership.</p>
  </section>
  <section>
    <h2>Experience</h2>
    <div>
      <h3>Senior Software Engineer — Acme Corp</h3>
      <p>2021 - Present</p>
      <ul>
        <li>Built real-time data pipeline processing 5M events/day</li>
        <li>Reduced deployment time by 60%</li>
        <li>Mentored 4 junior engineers</li>
      </ul>
    </div>
  </section>
</div>`;

const MOCK_RESUME_CONTENT = {
  professionalSummary: 'Experienced engineer with expertise in distributed systems.',
  headline: 'Senior Software Engineer · Platform',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '+1 555-1234',
  location: 'San Francisco, US',
  experience: [
    { title: 'Senior Software Engineer', company: 'Acme Corp', duration: '2021 - Present', bullets: ['Built pipeline'] },
  ],
  education: [{ school: 'Stanford University', degree: 'B.S. Computer Science', year: '2018' }],
  skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS'],
  certifications: [],
  courses: [],
  languages: ['English'],
  templateId: 'modern',
};

// ---------------------------------------------------------------------------
// Test
// ---------------------------------------------------------------------------

test.describe('Main resume generation flow', () => {
  test.beforeEach(async ({ page }) => {
    // Intercept the generate-resume API so we never hit Gemini
    await page.route('**/api/generate-resume', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ html: MOCK_GENERATED_HTML, resumeContent: MOCK_RESUME_CONTENT }),
      });
    });

    // Intercept generate-field (headline generation) to avoid AI calls
    await page.route('**/api/generate-field', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ text: 'Senior Software Engineer · Systems · Leadership' }),
      });
    });

    // Intercept ATS score API
    await page.route('**/api/ats-score', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ score: 82, suggestions: ['Add more keywords'], keywords: ['TypeScript', 'React'] }),
      });
    });

    // Intercept checkout to avoid real Stripe calls
    await page.route('**/api/checkout', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ url: 'https://checkout.stripe.com/test_session' }),
      });
    });

    // Remove the Next.js dev overlay that intercepts pointer events
    await page.addInitScript(() => {
      // Continuously remove the overlay as Next.js re-injects it
      setInterval(() => {
        document.querySelectorAll('nextjs-portal').forEach((el) => el.remove());
        // Also remove the script that creates it
        document.querySelectorAll('script[data-nextjs-dev-overlay]').forEach((el) => el.remove());
      }, 100);
    });
  });

  test('template selection → wizard → generate → preview', async ({ page }) => {
    // ── 1. Navigate to the landing page ──
    await page.goto('/');
    // Remove Next.js dev overlay after page load
    await page.evaluate(() => {
      document.querySelectorAll('nextjs-portal').forEach(el => el.remove());
    });
    await expect(page).toHaveTitle(/EasyResume/i);

    // ── 2. Select a template from the gallery ──
    const modernCard = page.getByRole('button', { name: 'Select Modern template' });
    // The gallery may be below the fold; scroll to it
    await modernCard.scrollIntoViewIfNeeded();
    await expect(modernCard).toBeVisible();
    // Modern is selected by default, but click to confirm interaction works
    await modernCard.click();

    // ── 3. Click "Start from scratch" ──
    const startScratch = page.getByRole('button', { name: /Start from scratch/i });
    await startScratch.scrollIntoViewIfNeeded();
    await startScratch.click();

    // ── 4. Role modal → enter job title → submit ──
    const roleHeading = page.getByRole('heading', { name: /target job/i });
    await expect(roleHeading).toBeVisible();
    await page.getByPlaceholder(/Senior Java Developer/i).fill('Senior Software Engineer');
    await page.getByRole('button', { name: /Continue/i }).click();

    // ── 5. Wizard: Step 1 — Basics ──
    await expect(page.getByText(/Step 1/i)).toBeVisible();
    await fillBasics(page);
    await clickNext(page);

    // ── 6. Wizard: Step 2 — Experience ──
    await expect(page.getByText(/Step 2/i)).toBeVisible();
    await fillExperience(page);
    await clickNext(page);

    // ── 7. Wizard: Step 3 — Education ──
    await expect(page.getByText(/Step 3/i)).toBeVisible();
    await fillEducation(page);
    await clickNext(page);

    // ── 8. Wizard: Step 4 — Skills ──
    await expect(page.getByText(/Step 4/i)).toBeVisible();
    await fillSkills(page);
    await clickNext(page);

    // ── 9. Wizard: Step 5 — Last step ──
    await expect(page.getByText(/Step 5/i)).toBeVisible();
    await fillFinal(page);

    // ── 10. Generate resume ──
    const generateButton = page.getByRole('button', { name: /Generate My Resume with AI/i });
    await generateButton.scrollIntoViewIfNeeded();

    // The button should now be enabled (readiness ≥ 70%)
    await expect(generateButton).toBeEnabled({ timeout: 5000 });
    await generateButton.click();

    // ── 11. Preview modal appears ──
    const previewHeading = page.getByRole('heading', { name: /Preview Mode/i });
    await expect(previewHeading).toBeVisible({ timeout: 15000 });

    // Verify the generated HTML is rendered inside the preview
    const previewFrame = page.locator('#resume-root, iframe, [class*="preview"]').first();
    await expect(previewFrame).toBeVisible();

    // ── 12. Download/Checkout button is visible ──
    const downloadButton = page.getByRole('button', { name: /Download Final/i });
    await expect(downloadButton).toBeVisible();
  });

  test('selecting a different template updates the gallery selection', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      document.querySelectorAll('nextjs-portal').forEach(el => el.remove());
    });

    // Classic card should not have the selected border initially (Modern is default)
    const classicCard = page.getByRole('button', { name: 'Select Classic template' });
    await classicCard.scrollIntoViewIfNeeded();
    await classicCard.click();

    // After clicking Classic, it should get the selected visual treatment
    await expect(classicCard).toHaveClass(/border-blue-500/);

    // Modern card should lose the selected style
    const modernCard = page.getByRole('button', { name: 'Select Modern template' });
    await expect(modernCard).not.toHaveClass(/border-blue-500/);
  });
});
