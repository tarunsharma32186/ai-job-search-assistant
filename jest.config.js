/** @type {import('jest').Config} */
export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      useESM: true,
      tsconfig: {
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
        strict: true,
        isolatedModules: true,
        esModuleInterop: true
      }
    }]
  },
  collectCoverageFrom: ['src/**/*.ts', '!src/index.ts', '!src/mcp/server.ts'],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov']
};
