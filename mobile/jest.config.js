/** @type {import('jest').Config} */
const config = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '^@shared/(.*)$': '<rootDir>/../shared/types/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|expo-notifications)',
  ],
};

module.exports = config;
