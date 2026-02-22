module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>'],
  testMatch: ['**/__tests__/**/*.(test|spec).ts', '**/__tests__/**/*.(test|spec).tsx'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  moduleDirectories: ['node_modules', '<rootDir>'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  collectCoverage: true,
  collectCoverageFrom: [
    'services/**/*.ts',
    'lib/**/*.ts',
    'app/api/**/*.ts',
    'components/**/*.tsx',
    'contexts/**/*.tsx',
    '!**/node_modules/**',
    '!**/*.d.ts',
  ],
  setupFiles: ['<rootDir>/jest.setup.js'],
};
