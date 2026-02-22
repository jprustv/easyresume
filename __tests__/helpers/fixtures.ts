/**
 * Shared test fixtures for EasyResume tests.
 * Provides reusable sample data matching the application types.
 */
import { ProfileData, INITIAL_PROFILE_DATA, Experience, Education, Certification, Course } from '../../types';

// --------------- Profile Data Fixtures ---------------

/** Minimal valid profile — just enough to pass readiness checks */
export const MINIMAL_PROFILE: ProfileData = {
  ...INITIAL_PROFILE_DATA,
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  role: 'Software Engineer',
  targetJobTitle: 'Senior Software Engineer',
  skills: ['TypeScript', 'React', 'Node.js'],
  experience: [
    {
      title: 'Software Engineer',
      company: 'Acme Corp',
      duration: '2022 - Present',
      bullets: ['Built scalable microservices', 'Led team of 5 developers'],
    },
  ],
  education: [{ school: 'MIT', degree: 'BSc Computer Science', year: '2020' }],
  aboutBullets: ['Passionate about clean code', 'Open source contributor'],
  avatarUrl: 'data:image/png;base64,iVBOR',
  languages: ['English', 'Portuguese'],
  certifications: [{ name: 'AWS Solutions Architect', issuer: 'Amazon', year: '2023' }],
  courses: [{ name: 'ML Specialization', institution: 'Coursera', year: '2024' }],
};

/** Fully populated profile for comprehensive testing */
export const FULL_PROFILE: ProfileData = {
  ...MINIMAL_PROFILE,
  phone: '+1 555-0100',
  location: 'San Francisco, CA',
  linkedinUrl: 'https://linkedin.com/in/janedoe',
  portfolioUrl: 'https://janedoe.dev',
  extraInformation: 'Available for remote work worldwide',
  detectedLanguage: 'en',
  age: 28,
  profileStrength: 95,
};

/** Empty profile — all fields at initial state */
export const EMPTY_PROFILE: ProfileData = { ...INITIAL_PROFILE_DATA };

/** Brazilian portuguese profile */
export const PT_PROFILE: ProfileData = {
  ...MINIMAL_PROFILE,
  fullName: 'João Silva',
  email: 'joao@example.com.br',
  role: 'Engenheiro de Software',
  targetJobTitle: 'Engenheiro de Software Sênior',
  skills: ['TypeScript', 'React', 'Node.js'],
  detectedLanguage: 'pt',
  languages: ['Português', 'Inglês'],
};

// --------------- Experience Fixtures ---------------

export const SAMPLE_EXPERIENCE: Experience = {
  title: 'Senior Developer',
  company: 'Tech Startup Inc.',
  duration: '2021 - 2024',
  bullets: [
    'Architected microservices handling 10M+ requests/day',
    'Reduced deployment time by 60% with CI/CD pipeline',
    'Mentored 3 junior developers',
  ],
};

export const EXPERIENCE_NO_BULLETS: Experience = {
  title: 'Junior Developer',
  company: 'First Corp',
  duration: '2019 - 2021',
  bullets: [],
};

// --------------- Payment / Resume Fixtures ---------------

export const SAMPLE_RESUME_ID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
export const SAMPLE_USER_ID = 'user-uuid-1234-5678-9abc';

export const PAID_PAYMENT_RECORD = {
  user_id: SAMPLE_USER_ID,
  has_paid: true,
  resume_id: SAMPLE_RESUME_ID,
  created_at: '2026-02-20T10:00:00Z',
  email: 'jane@example.com',
};

export const UNPAID_PAYMENT_RECORD = {
  ...PAID_PAYMENT_RECORD,
  has_paid: false,
};

export const SAMPLE_RESUME_ROW = {
  id: SAMPLE_RESUME_ID,
  user_id: SAMPLE_USER_ID,
  storage_path: `${SAMPLE_USER_ID}/resumes/${SAMPLE_RESUME_ID}.pdf`,
  status: 'generated',
};

// --------------- Stripe Fixtures ---------------

export const SAMPLE_STRIPE_SESSION = {
  id: 'cs_test_123',
  url: 'https://checkout.stripe.com/pay/cs_test_123',
};

export const SAMPLE_STRIPE_PRICE = {
  id: 'price_test_usd',
  unit_amount: 499,
  currency: 'usd',
};

export const SAMPLE_STRIPE_PRICE_BRL = {
  id: 'price_test_brl',
  unit_amount: 2499,
  currency: 'brl',
};

// --------------- Webhook Fixtures ---------------

export const SAMPLE_CHECKOUT_COMPLETED_EVENT = {
  type: 'checkout.session.completed',
  data: {
    object: {
      metadata: {
        userId: SAMPLE_USER_ID,
        resumeId: SAMPLE_RESUME_ID,
        language: 'en',
      },
      customer_details: {
        email: 'jane@example.com',
      },
    },
  },
};

// --------------- HTML Fixtures ---------------

export const SAMPLE_GENERATED_HTML = `
<div class="resume max-w-4xl mx-auto p-8 bg-white">
  <h1 class="text-3xl font-bold">Jane Doe</h1>
  <h2 class="text-xl text-gray-600">Senior Software Engineer</h2>
  <section class="mt-6">
    <h3 class="font-semibold">Experience</h3>
    <p>Software Engineer at Acme Corp (2022 - Present)</p>
  </section>
</div>
`;
