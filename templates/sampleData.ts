import type { ResumeContent } from '../types';

/**
 * Realistic sample data used for gallery previews and template development.
 * "Emily Carter, Sr. Data Analyst" — matches the LandingHero mockup persona.
 */
export const SAMPLE_RESUME_CONTENT: ResumeContent = {
  // AI-generated / enhanced
  professionalSummary:
    'Senior Data Analyst with 7+ years of experience transforming complex datasets into actionable business insights. Proven track record of driving revenue growth through predictive modeling and cross-functional collaboration. Passionate about building scalable analytics solutions that empower data-driven decision-making.',
  headline: 'Senior Data Analyst · Business Intelligence · Machine Learning',
  aboutHighlights: [
    'Led analytics initiatives contributing to $4.2M incremental revenue.',
    'Built and deployed end-to-end ML pipelines serving 50K+ daily predictions.',
    'Mentored a team of 4 junior analysts, raising overall dashboard adoption by 35%.',
  ],
  sectionOrder: [
    'professionalSummary',
    'experience',
    'education',
    'skills',
    'certifications',
    'courses',
    'languages',
  ],

  // Identity
  fullName: 'Emily Carter',
  email: 'emily.carter@example.com',
  phone: '+1 (555) 987-6543',
  location: 'San Francisco, CA',
  linkedinUrl: 'https://linkedin.com/in/emilycarter',
  portfolioUrl: 'https://emilycarter.dev',
  avatarUrl: '/images/maya.png',

  // Experience
  experience: [
    {
      title: 'Senior Data Analyst',
      company: 'Stripe',
      duration: 'Jan 2021 – Present',
      bullets: [
        'Designed and maintained executive dashboards in Looker, reducing reporting turnaround from 5 days to under 4 hours.',
        'Built a churn-prediction model (XGBoost) that identified at-risk merchants 30 days in advance, saving an estimated $1.8M ARR.',
        'Partnered with Product and Engineering to instrument event tracking for 12 new features, improving funnel visibility by 40%.',
        'Automated quarterly business reviews with Python + dbt, cutting manual effort by 60%.',
      ],
    },
    {
      title: 'Data Analyst',
      company: 'Salesforce',
      duration: 'Jun 2017 – Dec 2020',
      bullets: [
        'Developed a customer segmentation framework using k-means clustering, enabling targeted campaigns that boosted conversion rates by 22%.',
        'Created a real-time anomaly detection pipeline (PySpark) that flagged revenue discrepancies within 15 minutes.',
        'Collaborated with the Finance team to build forecasting models, achieving 95% accuracy for quarterly revenue projections.',
      ],
    },
  ],

  // Education
  education: [
    {
      school: 'University of California, Berkeley',
      degree: 'M.S. in Data Science',
      year: '2017',
    },
    {
      school: 'University of Michigan',
      degree: 'B.S. in Statistics',
      year: '2015',
    },
  ],

  // Skills
  skills: [
    'Python',
    'SQL',
    'R',
    'Tableau',
    'Looker',
    'dbt',
    'Spark',
    'TensorFlow',
  ],
  skillGroups: [
    { category: 'Languages', skills: ['Python', 'SQL', 'R'] },
    { category: 'BI & Visualization', skills: ['Tableau', 'Looker'] },
    { category: 'Data Engineering', skills: ['dbt', 'Spark', 'Airflow'] },
    { category: 'Machine Learning', skills: ['TensorFlow', 'XGBoost', 'scikit-learn'] },
  ],

  // Certifications
  certifications: [
    {
      name: 'Google Professional Data Engineer',
      issuer: 'Google Cloud',
      year: '2022',
    },
    {
      name: 'AWS Certified Data Analytics – Specialty',
      issuer: 'Amazon Web Services',
      year: '2021',
    },
  ],

  // Courses
  courses: [
    {
      name: 'Machine Learning Specialization',
      institution: 'Stanford Online (Coursera)',
      year: '2020',
    },
  ],

  // Languages
  languages: ['English (Native)', 'Spanish (Conversational)'],

  // Meta
  templateId: 'modern',
  detectedLanguage: 'en',
};
