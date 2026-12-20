/** User-owned career profile used to personalize job-search assistance. */
export const userProfile = {
  headline: 'Senior Software Engineer',
  experienceYears: 5,
  summary: 'Full-stack engineer focused on Node.js, TypeScript, APIs and data-driven applications.',
  skills: [
    'JavaScript', 'TypeScript', 'Node.js', 'Express.js', '.NET Core', 'Angular',
    'PostgreSQL', 'MongoDB', 'MS SQL Server', 'Prisma', 'Redis', 'RabbitMQ',
    'Docker', 'GitHub Actions', 'REST APIs', 'Microservices', 'JWT', 'Playwright', 'Jest'
  ],
  targetRoles: ['Senior Node.js Developer', 'Senior Backend Developer', 'Full Stack Developer', 'Technical Lead'],
  preferredLocations: ['Bengaluru', 'Hyderabad', 'Pune', 'Remote India'],
  preferredWorkModes: ['remote', 'hybrid', 'onsite']
} as const;

export type UserProfile = typeof userProfile;
