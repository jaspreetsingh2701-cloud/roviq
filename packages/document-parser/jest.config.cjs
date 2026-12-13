// Keep this package's Jest setup local so parser tests do not depend on the API app.
module.exports = {
  // Resolve TypeScript source and JSON imports used by the parser package.
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  // Use the conventional .spec.ts suffix for test discovery.
  testRegex: '.*\\.spec\\.ts$',
  // ts-jest transforms TypeScript tests for the Node-based Jest runtime.
  transform: { '^.+\\.(t|j)s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }] },
  // Parser contracts are server-side code and do not require a browser DOM.
  testEnvironment: 'node',
};