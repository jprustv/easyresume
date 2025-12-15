const ROLE_SKILL_MAP: Record<string, string[]> = {
  'software engineer': ['JavaScript', 'TypeScript', 'Node.js', 'React', 'Git', 'AWS'],
  'java developer': ['Java', 'Spring Boot', 'SQL', 'Maven', 'Git'],
  'marketing manager': ['SEO', 'Google Analytics', 'Copywriting', 'Paid Social', 'Email Marketing'],
  'product manager': ['Roadmapping', 'Prioritization', 'Stakeholder Management', 'A/B Testing'],
  'sales manager': ['CRM', 'Salesforce', 'Pipeline Management', 'Negotiation'],
  'data scientist': ['Python', 'Pandas', 'scikit-learn', 'SQL', 'Machine Learning'],
  'designer': ['Figma', 'Sketch', 'User Research', 'Prototyping', 'Design Systems'],
  'devops engineer': ['Kubernetes', 'Terraform', 'CI/CD', 'Docker', 'AWS'],
  'frontend engineer': ['React', 'CSS', 'TypeScript', 'Webpack', 'Testing Library'],
  'backend engineer': ['Node.js', 'Postgres', 'REST', 'Docker', 'Redis'],
  'full stack': ['React', 'Node.js', 'SQL', 'TypeScript', 'AWS'],
  'project manager': ['Agile', 'Scrum', 'Risk Management', 'MS Project', 'Jira'],
  'customer success': ['Onboarding', 'CSAT', 'Account Management', 'Zendesk'],
  'data analyst': ['SQL', 'Excel', 'Tableau', 'Looker', 'Python'],
  'content writer': ['SEO', 'Copywriting', 'CMS', 'Editing', 'Research'],
  'qa engineer': ['Test Automation', 'Selenium', 'Cypress', 'Jest', 'Bug Tracking'],
  'ux researcher': ['User Research', 'Interviewing', 'Usability Testing', 'Synthesis'],
  'ux designer': ['Figma', 'User Flows', 'Wireframing', 'Prototyping', 'Design Systems'],
  'growth marketer': ['Experimentation', 'Paid Acquisition', 'Analytics', 'Funnel Optimization'],
  'social media manager': ['Content Strategy', 'Community Management', 'Paid Social', 'Analytics'],
  'seo specialist': ['Keyword Research', 'Technical SEO', 'Content Optimization', 'Google Search Console'],
  'data engineer': ['ETL', 'Airflow', 'Spark', 'SQL', 'Data Modeling'],
  'machine learning engineer': ['Python', 'TensorFlow', 'PyTorch', 'ML Pipelines', 'Feature Engineering'],
  'mobile engineer': ['iOS', 'Android', 'React Native', 'Swift', 'Kotlin'],
  'ios developer': ['Swift', 'UIKit', 'Combine', 'Unit Testing', 'CocoaPods'],
  'android developer': ['Kotlin', 'Android SDK', 'Coroutines', 'Jetpack Compose'],
  'sre': ['Observability', 'Prometheus', 'Grafana', 'Incident Response', 'Kubernetes'],
  'security engineer': ['Vulnerability Assessment', 'Penetration Testing', 'IAM', 'Cloud Security'],
  'cloud engineer': ['AWS', 'GCP', 'Terraform', 'Kubernetes', 'CI/CD'],
  'solutions architect': ['Systems Design', 'AWS', 'GCP', 'Integration Patterns', 'Security'],
  'business analyst': ['Requirements Gathering', 'SQL', 'Stakeholder Management', 'Process Modeling'],
  'project coordinator': ['Scheduling', 'Jira', 'Communication', 'Risk Tracking'],
  'scrum master': ['Facilitation', 'Agile Coaching', 'Ceremony Management'],
  'hr recruiter': ['Sourcing', 'ATS', 'Interviewing', 'Offer Management'],
  'finance analyst': ['Financial Modeling', 'Excel', 'Forecasting', 'Reporting'],
  'operations manager': ['Process Improvement', 'Vendor Management', 'Logistics', 'KPI Tracking'],
  'bd manager': ['Prospecting', 'Partnerships', 'Negotiation', 'Pipeline Management'],
  'customer support': ['Zendesk', 'Troubleshooting', 'SLAs', 'Customer Satisfaction'],
  'technical writer': ['Documentation', 'API Docs', 'Markdown', 'Content Design'],
  'qa automation': ['Selenium', 'Cypress', 'Test Automation', 'CI Integration'],
  'devrel': ['Advocacy', 'Public Speaking', 'Technical Writing', 'Community Building'],
  'product designer': ['Figma', 'Prototyping', 'User Research', 'Design Systems'],
  'ecommerce manager': ['Shopify', 'PPC', 'Conversion Rate Optimization', 'Email Marketing'],
  'research scientist': ['Experimental Design', 'Data Analysis', 'Publication', 'Mathematics'],
  'database admin': ['Postgres', 'Replication', 'Backups', 'Performance Tuning'],
};

const ROLE_EXAMPLE_BULLETS: Record<string, string[]> = {
  'software engineer': ['Built and maintained REST APIs using Node.js', 'Reduced latency by 30% through query optimization', 'Led migration to microservices on AWS'],
  'marketing manager': ['Managed $50k/month paid social campaigns', 'Improved organic traffic by 40% through SEO', 'Launched 3 cross-channel campaigns that increased MQLs'],
  'sales manager': ['Exceeded quarterly quota by 120%', 'Managed a pipeline of 300+ leads', 'Coached a team of 6 sales reps to increase close rate'],
  'product manager': ['Owned roadmap for 2 major product launches', 'Conducted user research with 50+ participants', 'Defined KPIs and improved activation by 18%'],
  'frontend engineer': ['Built responsive React components and improved performance by 20%', 'Implemented design system components in Figma/Storybook', 'Improved Lighthouse score from 45 to 90'],
  'backend engineer': ['Designed and implemented REST APIs with Node.js and Postgres', 'Improved database query performance reducing response times by 40%', 'Built background workers to process 10k jobs/day'],
  'data scientist': ['Trained predictive models that improved churn prediction by 25%', 'Built automatic feature pipelines using Airflow', 'Presented results to stakeholders and influenced roadmap'],
  'data engineer': ['Built ETL pipelines with Spark and Airflow', 'Cut data pipeline failure rate by 70% via monitoring and retries', 'Designed data models for analytics and reporting'],
  'devops engineer': ['Built Kubernetes clusters and CI/CD pipelines', 'Automated deployments reducing lead time by 60%', 'Implemented infrastructure as code with Terraform'],
  'ux designer': ['Led user research sessions and usability tests with 30 participants', 'Designed prototypes that increased task success by 15%', 'Created and maintained a component library in Figma'],
  'mobile engineer': ['Built native iOS features in Swift supporting 50k daily users', 'Optimized app startup time by 35%', 'Implemented offline sync and background updates'],
  'machine learning engineer': ['Productionized models with TensorFlow and Kubeflow', 'Reduced model latency by 3x through quantization and batching', 'Built automated training pipelines and CI for models'],
  'sre': ['Improved system SLOs and reduced incidents by 40%', 'Built monitoring and alerting with Prometheus + Grafana', 'Led post-incident reviews and remediation efforts'],
  'security engineer': ['Performed vulnerability assessments and reduced critical findings by 80%', 'Implemented IAM best practices and hardened cloud services', 'Led threat modeling sessions for new products'],
  'customer success': ['Reduced churn by 15% through proactive onboarding', 'Scaled support processes and improved NPS by 10 points', 'Built customer playbooks and health scoring'],
  'product designer': ['Led end-to-end designs for two major launches', 'Ran A/B tests that increased activation by 12%', 'Created high-fidelity prototypes and specs for engineering'],
  'project manager': ['Delivered cross-functional projects on time and under budget', 'Reduced project blockers by introducing weekly syncs and dashboards', 'Managed risks and stakeholder communications effectively'],
  'seo specialist': ['Improved organic search traffic by 60% with technical and content SEO', 'Audited site and fixed technical issues decreasing crawl errors', 'Implemented content strategy with measurable keyword gains'],
  'ecommerce manager': ['Increased conversion rate by 18% via checkout optimization', 'Managed product listings and PPC campaigns with strong ROI', 'Scaled promotions and seasonal campaigns successfully'],
  'qa automation': ['Built E2E test suites in Cypress reducing manual regressions', 'Integrated tests into CI to catch issues before release', 'Authored test plans and coordinated QA efforts across teams'],
  'ux researcher': ['Led generative and usability sessions informing product decisions', 'Synthesized research into actionable insights for the team', 'Created personas and journey maps used by product and design'],
  'business analyst': ['Gathered requirements and translated into clear acceptance criteria', 'Built dashboards and reports that informed leadership decisions', 'Managed stakeholder expectation and delivery timelines'],
  'finance analyst': ['Prepared financial forecasts and variance analysis', 'Built dashboards to track revenue and cost KPIs', 'Supported quarterly budgeting and forecasting processes'],
  'operations manager': ['Optimized operations workflows reducing costs by 12%', 'Managed vendor relationships and improved SLAs', 'Implemented KPIs and dashboards for operational health'],
  'research scientist': ['Published in peer-reviewed journals and presented at conferences', 'Designed experiments and analyzed results with statistical rigor', 'Collaborated with cross-functional teams to transfer research to product'],
  'database admin': ['Managed Postgres clusters with automated backups and monitoring', 'Tuned queries and indexes to reduce query times', 'Maintained replication and disaster recovery procedures'],
  'devrel': ['Built developer tutorials and sample apps', 'Presented at conferences and grew community engagement', 'Worked with product to improve DX and API usability'],
  'technical writer': ['Authored API documentation and developer guides', 'Reduced support tickets by clarifying onboarding docs', 'Maintained documentation site and writing standards'],
  'hr recruiter': ['Sourced and hired top talent across engineering and product', 'Reduced time-to-fill through process improvements', 'Built scalable interview loops and candidate experience'],
  'bd manager': ['Established partnerships that drove 20% new revenue', 'Negotiated contracts and closed strategic deals', 'Built go-to-market strategies and partner programs'],
  'customer support': ['Maintained SLAs and improved first response time', 'Built support knowledge base and reduced repeat tickets', 'Mentored junior agents and established quality processes'],
};

export function suggestSkillsForTitle(title?: string): string[] {
  if (!title) return [];
  const t = title.toLowerCase();
  // Try direct matches
  for (const key of Object.keys(ROLE_SKILL_MAP)) {
    if (t.includes(key)) return ROLE_SKILL_MAP[key];
  }
  // fallback: return common skills inferred from tokens
  const tokens = t.split(/[^a-z0-9]+/).filter(Boolean);
  const guesses = new Set<string>();
  if (tokens.includes('java')) ROLE_SKILL_MAP['java developer']?.forEach(s => guesses.add(s));
  if (tokens.includes('react')) ['React','TypeScript','CSS'].forEach(s => guesses.add(s));
  if (tokens.includes('marketing')) ROLE_SKILL_MAP['marketing manager']?.forEach(s => guesses.add(s));
  if (guesses.size > 0) return Array.from(guesses);
  // ultimate fallback: generic soft skills
  return ['Communication','Problem Solving','Teamwork'];
}

export function suggestExampleBulletsForTitle(title?: string): string[] {
  if (!title) return [];
  const t = title.toLowerCase();
  for (const key of Object.keys(ROLE_EXAMPLE_BULLETS)) {
    if (t.includes(key)) return ROLE_EXAMPLE_BULLETS[key];
  }
  return [];
}
