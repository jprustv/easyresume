const ROLE_SKILL_MAP_EN: Record<string, string[]> = {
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

const ROLE_SKILL_MAP_PT: Record<string, string[]> = {
  'engenheiro de software': ['JavaScript', 'TypeScript', 'Node.js', 'React', 'Git', 'AWS'],
  'desenvolvedor java': ['Java', 'Spring Boot', 'SQL', 'Maven', 'Git'],
  'gerente de marketing': ['SEO', 'Google Analytics', 'Copywriting', 'Paid Social', 'Email Marketing'],
  'gerente de produto': ['Roadmapping', 'Priorização', 'Gerenciamento de Stakeholders', 'A/B Testing'],
  'gerente de vendas': ['CRM', 'Salesforce', 'Gerenciamento de Pipeline', 'Negociação'],
  'cientista de dados': ['Python', 'Pandas', 'scikit-learn', 'SQL', 'Machine Learning'],
  'designer': ['Figma', 'Sketch', 'Pesquisa com usuários', 'Prototipagem', 'Design Systems'],
  'engenheiro de devops': ['Kubernetes', 'Terraform', 'CI/CD', 'Docker', 'AWS'],
  'engenheiro frontend': ['React', 'CSS', 'TypeScript', 'Webpack', 'Testing Library'],
  'engenheiro backend': ['Node.js', 'Postgres', 'REST', 'Docker', 'Redis'],
  'full stack': ['React', 'Node.js', 'SQL', 'TypeScript', 'AWS'],
  'gerente de projeto': ['Agile', 'Scrum', 'Gerenciamento de Risco', 'MS Project', 'Jira'],
  'customer success': ['Onboarding', 'CSAT', 'Gerenciamento de Contas', 'Zendesk'],
  'analista de dados': ['SQL', 'Excel', 'Tableau', 'Looker', 'Python'],
  'redator de conteúdo': ['SEO', 'Copywriting', 'CMS', 'Edição', 'Pesquisa'],
  'engenheiro de QA': ['Automação de Testes', 'Selenium', 'Cypress', 'Jest', 'Rastreamento de Bugs'],
  'pesquisador ux': ['Pesquisa com usuários', 'Entrevistas', 'Testes de Usabilidade', 'Síntese'],
  'designer ux': ['Figma', 'Fluxos de Usuário', 'Wireframing', 'Prototipagem', 'Design Systems'],
  'growth marketer': ['Experimentação', 'Acompanhamento Pago', 'Analytics', 'Otimização de Funil'],
  'gerente de mídias sociais': ['Estratégia de Conteúdo', 'Gestão de Comunidade', 'Paid Social', 'Analytics'],
  'especialista em seo': ['Pesquisa de Palavras-chave', 'SEO Técnico', 'Otimização de Conteúdo', 'Google Search Console'],
  'engenheiro de dados': ['ETL', 'Airflow', 'Spark', 'SQL', 'Modelagem de Dados'],
  'engenheiro de machine learning': ['Python', 'TensorFlow', 'PyTorch', 'Pipelines de ML', 'Engenharia de Features'],
  'engenheiro mobile': ['iOS', 'Android', 'React Native', 'Swift', 'Kotlin'],
  'desenvolvedor ios': ['Swift', 'UIKit', 'Combine', 'Unit Testing', 'CocoaPods'],
  'desenvolvedor android': ['Kotlin', 'Android SDK', 'Coroutines', 'Jetpack Compose'],
  'sre': ['Observability', 'Prometheus', 'Grafana', 'Resposta a Incidentes', 'Kubernetes'],
  'engenheiro de segurança': ['Avaliação de Vulnerabilidades', 'Teste de Penetração', 'IAM', 'Segurança em Nuvem'],
  'engenheiro de nuvem': ['AWS', 'GCP', 'Terraform', 'Kubernetes', 'CI/CD'],
  'consultor de soluções': ['Design de Sistemas', 'AWS', 'GCP', 'Padrões de Integração', 'Segurança'],
  'analista de negócios': ['Levantamento de Requisitos', 'SQL', 'Gerenciamento de Stakeholders', 'Modelagem de Processos'],
  'coordenador de projeto': ['Agendamento', 'Jira', 'Comunicação', 'Rastreamento de Riscos'],
  'scrum master': ['Facilitação', 'Coaching Agile', 'Gestão de Cerimônias'],
  'recrutador rh': ['Sourcing', 'ATS', 'Entrevistas', 'Gestão de Oferta'],
  'analista financeiro': ['Modelagem Financeira', 'Excel', 'Previsão', 'Relatórios'],
  'gerente de operações': ['Melhoria de Processos', 'Gestão de Fornecedores', 'Logística', 'Rastreamento de KPI'],
  'bd manager': ['Prospecção', 'Parcerias', 'Negociação', 'Gestão de Pipeline'],
  'suporte ao cliente': ['Zendesk', 'Solução de Problemas', 'SLAs', 'Satisfação do Cliente'],
  'redator técnico': ['Documentação', 'API Docs', 'Markdown', 'Design de Conteúdo'],
  'qa automation': ['Selenium', 'Cypress', 'Automação de Testes', 'Integração CI'],
  'devrel': ['Advocacy', 'Public Speaking', 'Technical Writing', 'Community Building'],
  'product designer': ['Figma', 'Prototipagem', 'Pesquisa com usuários', 'Design Systems'],
  'gerente ecommerce': ['Shopify', 'PPC', 'Otimização da Taxa de Conversão', 'Email Marketing'],
  'pesquisador': ['Design Experimental', 'Análise de Dados', 'Publicação', 'Matemática'],
  'db admin': ['Postgres', 'Replicação', 'Backups', 'Aprimoramento de Performance'],
};

const ROLE_EXAMPLE_BULLETS_EN: Record<string, string[]> = {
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

const ROLE_EXAMPLE_BULLETS_PT: Record<string, string[]> = {
  'engenheiro de software': ['Desenvolveu e manteve APIs REST usando Node.js', 'Reduziu latência em 30% através de otimização de consultas', 'Liderou migração para microserviços na AWS'],
  'gerente de marketing': ['Gerenciou campanhas pagas de $50k/mês', 'Aumentou o tráfego orgânico em 40% via SEO', 'Lançou 3 campanhas multicanais que aumentaram MQLs'],
  'gerente de vendas': ['Superou a meta trimestral em 120%', 'Gerenciou um pipeline de +300 leads', 'Treinou 6 representantes de vendas para aumentar taxa de fechamento'],
  'gerente de produto': ['Responsável pelo roadmap de 2 lançamentos principais', 'Conduziu pesquisa com 50+ participantes', 'Definiu KPIs e aumentou ativação em 18%'],
  'engenheiro frontend': ['Criou componentes React responsivos e melhorou performance em 20%', 'Implementou componentes de design system em Figma/Storybook', 'Melhorou pontuação Lighthouse de 45 para 90'],
  'engenheiro backend': ['Projetou e implementou APIs REST com Node.js e Postgres', 'Melhorou performance de consultas reduzindo tempos de resposta em 40%', 'Criou workers para processar 10k jobs/dia'],
  'cientista de dados': ['Treinou modelos preditivos que melhoraram previsão de churn em 25%', 'Construiu pipelines de features automáticas usando Airflow', 'Apresentou resultados para stakeholders influenciando o roadmap'],
  'engenheiro de dados': ['Construiu pipelines ETL com Spark e Airflow', 'Reduziu falha em pipelines em 70% via monitoramento e retries', 'Projetou modelos de dados para analytics e reporting'],
  'engenheiro de devops': ['Criou clusters Kubernetes e pipelines CI/CD', 'Automatizou deploys reduzindo lead time em 60%', 'Implementou infraestrutura como código com Terraform'],
  'designer ux': ['Conduziu pesquisas e testes de usabilidade com 30 participantes', 'Projetou protótipos que aumentaram sucesso de tarefas em 15%', 'Criou e manteve uma biblioteca de componentes em Figma'],
  'engenheiro mobile': ['Desenvolveu features nativas iOS em Swift para 50k usuários diários', 'Otimização de tempo de startup em 35%', 'Implementou sincronização offline e atualizações em background'],
  'engenheiro de ml': ['Colocou modelos em produção com TensorFlow e Kubeflow', 'Reduziu latência de modelos em 3x com quantização e batching', 'Criou pipelines de treino automáticas e CI para modelos'],
  'sre': ['Melhorou SLOs e reduziu incidentes em 40%', 'Criou monitoramento e alertas com Prometheus + Grafana', 'Liderou análises pós-incidente e remediações'],
  'engenheiro de segurança': ['Realizou avaliações de vulnerabilidades reduzindo achados críticos em 80%', 'Implementou boas práticas de IAM e fortaleceu serviços em nuvem', 'Conduziu threat modeling para novos produtos'],
  'customer success': ['Reduziu churn em 15% por onboarding proativo', 'Escalou processos de suporte e aumentou NPS em 10 pontos', 'Criou playbooks e scoring de saúde do cliente'],
  'product designer': ['Conduziu designs end-to-end para dois lançamentos principais', 'Realizou A/B tests que aumentaram ativação em 12%', 'Criou protótipos de alta fidelidade e especificações para engenharia'],
  'gerente de projeto': ['Entregou projetos cross-functional no prazo e abaixo do orçamento', 'Reduziu blockers introduzindo syncs semanais e dashboards', 'Gerenciou riscos e comunicações com stakeholders de forma eficaz'],
  'especialista seo': ['Melhorou tráfego orgânico em 60% com SEO técnico e de conteúdo', 'Auditou site e corrigiu issues diminuindo erros de crawl', 'Implementou estratégia de conteúdo com ganhos mensuráveis de palavras-chave'],
};

export function suggestSkillsForTitle(title?: string, language: 'en' | 'pt' = 'en'): string[] {
  if (!title) return [];
  const t = title.toLowerCase();
  const primaryMap = language === 'pt' ? ROLE_SKILL_MAP_PT : ROLE_SKILL_MAP_EN;
  const secondaryMap = language === 'pt' ? ROLE_SKILL_MAP_EN : ROLE_SKILL_MAP_PT;

  // Try direct matches in primary language map
  for (const key of Object.keys(primaryMap)) {
    if (t.includes(key)) return primaryMap[key];
  }
  // Check the other language map in case the title is in the opposite language
  for (const key of Object.keys(secondaryMap)) {
    if (t.includes(key)) return secondaryMap[key];
  }

  // fallback: return common skills inferred from tokens (language-aware)
  const tokens = t.split(/[^a-z0-9áéíóúãõâêôçñ]+/i).map(s => s.toLowerCase()).filter(Boolean);
  const guesses = new Set<string>();
  if (tokens.includes('java')) {
    const en = ROLE_SKILL_MAP_EN['java developer'] ?? [];
    en.forEach(s => guesses.add(s));
  }
  if (tokens.includes('react')) ['React','TypeScript','CSS'].forEach(s => guesses.add(s));
  if (tokens.includes('marketing')) (ROLE_SKILL_MAP_EN['marketing manager'] || []).forEach(s => guesses.add(s));
  if (guesses.size > 0) return Array.from(guesses);

  // No curated or token-based suggestions — return empty so callers can
  // attempt an async AI fallback when desired.
  return [];
}

export function suggestExampleBulletsForTitle(title?: string, language: 'en' | 'pt' = 'en'): string[] {
  if (!title) return [];
  const t = title.toLowerCase();
  const primaryMap = language === 'pt' ? ROLE_EXAMPLE_BULLETS_PT : ROLE_EXAMPLE_BULLETS_EN;
  const secondaryMap = language === 'pt' ? ROLE_EXAMPLE_BULLETS_EN : ROLE_EXAMPLE_BULLETS_PT;
  for (const key of Object.keys(primaryMap)) {
    if (t.includes(key)) return primaryMap[key];
  }
  // Try the other language map as a fallback
  for (const key of Object.keys(secondaryMap)) {
    if (t.includes(key)) return secondaryMap[key];
  }
  return [];
}

export async function suggestSkillsForTitleAsync(title?: string, language: 'en' | 'pt' = 'en'): Promise<string[]> {
  // First try curated map (including cross-language check)
  const curated = suggestSkillsForTitle(title, language);
  if (curated && curated.length > 0) return curated;

  // No curated match: prefer calling the server-side API from client
  try {
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      const url = `${window.location.origin}/api/generate-field`;
      const body = { field: 'skill_suggestions', title, language };
      const res = await fetch(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json && Array.isArray(json.skills) && json.skills.length > 0) return json.skills;
      }
    } else if (typeof window === 'undefined') {
      // Server-side path: call geminiService directly
      const gem = await import('../services/geminiService');
      if (typeof gem.generateSkillsForTitle === 'function') {
        const res = await gem.generateSkillsForTitle(title || '', { userLanguage: language });
        if (res && res.length > 0) return res;
      }
    } else {
      // Running in a client-like environment without a fetch implementation (e.g., jsdom test).
      // Avoid importing server-only modules that Jest cannot parse; return an empty
      // result so callers can handle gracefully (and tests can mock fetch explicitly).
      return [];
    }
  } catch (err) {
    console.error('suggestSkillsForTitleAsync error', err);
  }

  // As a final fallback, return localized generic soft skills
  return language === 'pt' ? ['Comunicação','Resolução de Problemas','Trabalho em Equipe'] : ['Communication','Problem Solving','Teamwork'];
}
