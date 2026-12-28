import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { AppHeader } from '../AppHeader';

const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    canGoBack: () => true,
    back: mockBack,
    replace: mockReplace,
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, style }: { children: React.ReactNode; style?: unknown }) => (
      <View style={style}>{children}</View>
    ),
  };
});

describe('AppHeader (PBI-10)', () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockReplace.mockClear();
  });

  it('renders the brand mark and display title when showBrandMark is true', async () => {
    const { getByTestId, getByText } = await render(
      <AppHeader title="Ya, ¿Qué Vemos?" isDisplay showBrandMark />
    );

    expect(getByText('Ya, ¿Qué Vemos?')).toBeTruthy();
    expect(getByTestId('app-header-brand-mark')).toBeTruthy();
  });

  it('omits the brand mark by default', async () => {
    const { queryByTestId, getByText } = await render(<AppHeader title="Resultados" />);

    expect(getByText('Resultados')).toBeTruthy();
    expect(queryByTestId('app-header-brand-mark')).toBeNull();
  });

  it('renders back and profile buttons and invokes handlers', async () => {
    const onProfilePress = jest.fn();
    const { getByLabelText, getByText } = await render(
      <AppHeader title="Tu Cuenta" showBack onProfilePress={onProfilePress} />
    );

    await fireEvent.press(getByText('< Volver'));
    expect(mockBack).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByLabelText('Abrir Para Ver y preferencias de trayecto'));
    expect(onProfilePress).toHaveBeenCalledTimes(1);
  });
});
