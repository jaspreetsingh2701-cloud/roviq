// Adapt Next.js's Jest preset for this application.
const nextJest = require('next/jest');

// Point the Next.js transformer at this app's configuration and source tree.
const createJestConfig = nextJest({ dir: './' });

// jsdom simulates browser DOM APIs for React component tests.
module.exports = createJestConfig({ testEnvironment: 'jsdom' });
