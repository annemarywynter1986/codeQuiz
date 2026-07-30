/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // Steers react-native-worklets away from its `.native` entry points, which
  // expect a native runtime that does not exist under Jest.
  resolver: '<rootDir>/node_modules/react-native-worklets/jest/resolver.js',
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
  moduleNameMapper: {
    // The theme imports global.css for its web font variables; Jest has no
    // CSS loader and nothing under test depends on those values.
    '\\.css$': '<rootDir>/__mocks__/style-mock.js',
  },
  // transformIgnorePatterns is inherited from jest-expo — it already whitelists
  // the expo and react-native scopes that ship untranspiled source.
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/app/**',
    '!src/data/questions/**',
  ],
};
