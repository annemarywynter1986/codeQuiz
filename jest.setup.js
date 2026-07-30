/* eslint-env jest */

// Reanimated's animations run on a native worklets runtime that does not exist
// under Jest. Its own mock makes the components render synchronously.
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// AsyncStorage ships an official in-memory mock for tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// SF Symbols are a native view; render a stand-in so trees stay inspectable.
jest.mock('expo-symbols', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    SymbolView: (props) => React.createElement(View, { ...props, testID: props.testID }),
  };
});

// Haptics are fire-and-forget side effects with nothing to assert.
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));
