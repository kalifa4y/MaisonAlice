import { useState, useEffect, useCallback } from 'react';
import { ThemeConfig, ThemePeriod } from '../types';
import { THEMES } from '../lib/constants';

function getPeriodByTime(): ThemePeriod {
  const currentHour = new Date().getHours();
  if (currentHour >= 0 && currentHour < 8) {
    return 'cheshire_night';
  } else if (currentHour >= 8 && currentHour < 16) {
    return 'mad_hatter_day';
  }
  return 'queen_of_hearts_evening';
}

/**
 * Current Underland realm.
 * Automatic by default (visitor's local time, refreshed every 10 s);
 * the visitor can pin another realm from the header clock (`onSelectRealm(null)` goes back to automatic).
 */
export function useTimeTheme() {
  const [autoPeriod, setAutoPeriod] = useState<ThemePeriod>(() => getPeriodByTime());
  const [manualPeriod, setManualPeriod] = useState<ThemePeriod | null>(null);
  const [currentTimeFormatted, setCurrentTimeFormatted] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      setCurrentTimeFormatted(`${hours}:${minutes}`);
      const period = getPeriodByTime();
      setAutoPeriod((prev) => (prev === period ? prev : period));
    };

    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  const currentPeriod: ThemePeriod = manualPeriod ?? autoPeriod;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentPeriod);
  }, [currentPeriod]);

  const onSelectRealm = useCallback((period: ThemePeriod | null) => {
    setManualPeriod(period);
  }, []);

  const currentTheme: ThemeConfig = THEMES[currentPeriod] || THEMES.cheshire_night;

  return {
    currentTheme,
    currentPeriod,
    autoPeriod,
    isManualOverride: manualPeriod !== null,
    onSelectRealm,
    currentTimeFormatted,
    allThemes: Object.values(THEMES),
  };
}
