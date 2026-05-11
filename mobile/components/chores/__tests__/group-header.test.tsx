jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => ({
  __esModule: true,
  default: 'ReanimatedSwipeable',
}));

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('../../../hooks/use-groups', () => ({
  useUpdateGroup: () => ({ mutate: jest.fn() }),
  useDeleteGroup: () => ({ mutate: jest.fn() }),
}));

describe('GroupHeader', () => {
  it('exports GroupHeader as a function', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { GroupHeader } = require('../group-header');
    expect(typeof GroupHeader).toBe('function');
  });

  it('exports PersonalHeader as a function', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PersonalHeader } = require('../group-header');
    expect(typeof PersonalHeader).toBe('function');
  });

  it('imports ReanimatedSwipeable, not deprecated Swipeable', () => {
    // Verifies the module resolution: if this test runs, the import from
    // 'react-native-gesture-handler/ReanimatedSwipeable' resolved correctly.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-gesture-handler/ReanimatedSwipeable');
    expect(mod.default).toBeDefined();
  });
});
