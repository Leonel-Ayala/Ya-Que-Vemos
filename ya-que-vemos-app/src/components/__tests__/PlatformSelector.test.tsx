import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SEED_PLATFORMS } from '../../data/seedData';
import { buildPlatformMatrix } from '../../domain/platformAvailability';
import { PlatformSelector } from '../PlatformSelector';

describe('PlatformSelector (INV-01 / ADR-05)', () => {
  it('renders all 8 platforms grouped into Suscripción and Gratis, blocking disabled presses', async () => {
    const matrix = buildPlatformMatrix(SEED_PLATFORMS, [
      {
        seriesId: 'dark',
        platformId: 'netflix',
        region: 'CL',
        isAvailable: true,
        seriesDeepUrl: 'https://www.netflix.com/title/80100172',
        verifiedAt: 1,
      },
    ]);

    const onSelect = jest.fn();
    const { getByTestId, getByText } = await render(
      <PlatformSelector platforms={matrix} onSelect={onSelect} />
    );

    // Group headers
    expect(getByText('Suscripción')).toBeTruthy();
    expect(getByText('Gratis y legal (con anuncios)')).toBeTruthy();

    // All 8 legal platforms remain visible
    expect(getByText('Netflix')).toBeTruthy();
    expect(getByText('Prime Video')).toBeTruthy();
    expect(getByText('Disney+')).toBeTruthy();
    expect(getByText('Max')).toBeTruthy();
    expect(getByText('Crunchyroll')).toBeTruthy();
    expect(getByText('Paramount+')).toBeTruthy();
    expect(getByText('Mercado Play')).toBeTruthy();
    expect(getByText('Pluto TV')).toBeTruthy();

    const netflixBtn = getByTestId('platform-netflix');
    const primeBtn = getByTestId('platform-prime');
    const plutoBtn = getByTestId('platform-pluto_tv');

    expect(netflixBtn.props.accessibilityState).toEqual({ disabled: false });
    expect(primeBtn.props.accessibilityState).toEqual({ disabled: true });
    expect(plutoBtn.props.accessibilityState).toEqual({ disabled: true });

    await fireEvent.press(primeBtn);
    await fireEvent.press(plutoBtn);
    expect(onSelect).not.toHaveBeenCalled();

    await fireEvent.press(netflixBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].platform.id).toBe('netflix');
  });
});
