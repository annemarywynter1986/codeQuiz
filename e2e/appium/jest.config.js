/**
 * Separate Jest project for the Appium suite: it drives a real simulator, so it
 * must not run alongside the fast unit tests.
 *
 * @type {import('jest').Config}
 */
module.exports = {
  rootDir: __dirname,
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/**/*.ios.test.ts'],
  // A simulator session is serial by nature.
  maxWorkers: 1,
  testTimeout: 600_000,
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: { module: 'commonjs', target: 'es2020', esModuleInterop: true, strict: false } }],
  },
};
