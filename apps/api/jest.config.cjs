// Jest configuration for the NestJS API package. CommonJS is used because Jest
// loads this configuration directly before compiling the TypeScript application.
module.exports = {
  // File types Jest can resolve when tests import application modules.
  moduleFileExtensions: ['js', 'json', 'ts'],
  // Resolve test paths from this API package rather than the monorepo root.
  rootDir: '.',
  // A .spec.ts suffix marks a file as a test suite.
  testRegex: '.*\\.spec\\.ts$',
  // ts-jest transforms TypeScript source and test files for the Jest runtime.
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  // Measure coverage for implementation code, not the tests themselves.
  collectCoverageFrom: ['src/**/*.(t|j)s'],
  // API tests run in Node; they do not need browser DOM APIs.
  testEnvironment: 'node',
};
