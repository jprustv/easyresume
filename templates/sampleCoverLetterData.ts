import type { CoverLetterContent } from '../types';

/**
 * Sample cover letter content used for marketing page previews.
 * Matches the SAMPLE_RESUME_CONTENT persona (Emily Carter, Sr. Data Analyst).
 */
export const SAMPLE_COVER_LETTER_CONTENT: CoverLetterContent = {
  greeting: 'Dear Hiring Manager,',
  opening:
    'I am writing to express my strong interest in the Senior Data Analyst position at your organization. With over eight years of experience transforming complex datasets into actionable business strategies, I am confident in my ability to drive meaningful impact for your team.',
  bodyParagraphs: [
    'In my current role as Senior Data Analyst at Stripe, I have led cross-functional analytics initiatives that directly influenced product roadmaps and revenue growth. By designing automated reporting pipelines using Python, SQL, and dbt, I reduced manual reporting time by 40% while improving data accuracy across 12 business units. My work on the churn prediction model contributed to a 15% improvement in customer retention over two quarters.',
    'Previously at Salesforce, I built executive dashboards in Tableau and Looker that became the primary decision-making tools for the C-suite. I collaborated closely with engineering and product teams to define KPIs, validate data quality, and deliver insights that shaped go-to-market strategies for three major product launches.',
    'What excites me most about this opportunity is the chance to combine my technical expertise in machine learning and statistical analysis with strategic business thinking. I thrive in environments where data-driven decisions are valued, and I am eager to bring my experience with tools like TensorFlow, Spark, and cloud analytics platforms to your team.',
  ],
  closing:
    'I would welcome the opportunity to discuss how my background in data analytics, cross-functional leadership, and predictive modeling can contribute to your organization\'s goals. Thank you for considering my application.',
  signOff: 'Best regards,',
  fullName: 'Emily Carter',
  email: 'emily.carter@email.com',
  phone: '(555) 123-4567',
  templateId: 'modern',
  detectedLanguage: 'en',
};
