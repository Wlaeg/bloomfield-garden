// Four-season calendar, weather transitions, featured demand bonuses, and daylight lighting.

export const SEASON_LENGTH_DAYS = 7;

export const SEASONS = [
  {
    key: 'spring',
    name: 'Spring',
    short: 'SPR',
    featuredCropId: 'dewberry',
    grassBase: '#6fae4d',
    grassShade: '#5d9640',
    grassHighlight: '#88c75e',
    fenceTint: '#9c6841',
    foliageColors: ['#f8b4c8', '#fff0a8', '#b7e87a'],
    evaporationChance: 0.45,
    rainChance: 0.28,
    frostChance: 0,
    bannerColor: '#69b34c',
  },
  {
    key: 'summer',
    name: 'Summer',
    short: 'SUM',
    featuredCropId: 'amber_sunflower',
    grassBase: '#7bb545',
    grassShade: '#629834',
    grassHighlight: '#9cd255',
    fenceTint: '#a66b38',
    foliageColors: ['#ffd447', '#ff8c42', '#fff3b0'],
    evaporationChance: 0.72,
    rainChance: 0.14,
    frostChance: 0,
    bannerColor: '#e09f3e',
  },
  {
    key: 'autumn',
    name: 'Autumn',
    short: 'AUT',
    featuredCropId: 'cider_pumpkin',
    grassBase: '#b89444',
    grassShade: '#997532',
    grassHighlight: '#d2ae58',
    fenceTint: '#7a4b2c',
    foliageColors: ['#e06d38', '#d44234', '#f2b138'],
    evaporationChance: 0.5,
    rainChance: 0.22,
    frostChance: 0.08,
    bannerColor: '#c96236',
  },
  {
    key: 'winter',
    name: 'Winter',
    short: 'WIN',
    featuredCropId: 'frost_turnip',
    grassBase: '#adc7cf',
    grassShade: '#8faab5',
    grassHighlight: '#d9ecf2',
    fenceTint: '#6c5a52',
    foliageColors: ['#e8f7fc', '#b6dce8', '#78b0c4'],
    evaporationChance: 0.3,
    rainChance: 0.1,
    frostChance: 0.36,
    bannerColor: '#5c97b8',
  },
];

export const WEATHERS = {
  SUNNY: { key: 'sunny', label: 'Sunny', autoWater: false, frost: false },
  SHOWERS: { key: 'showers', label: 'Rain', autoWater: true, frost: false },
  BREEZY: { key: 'breezy', label: 'Breeze', autoWater: false, frost: false },
  FROST: { key: 'frost', label: 'Frost', autoWater: false, frost: true },
};

export function createSeasonCalendar(startSeasonIndex = 0) {
  const index = ((startSeasonIndex % SEASONS.length) + SEASONS.length) % SEASONS.length;
  return {
    seasonIndex: index,
    day: 1,
    year: 1,
    totalDaysPlayed: 1,
    weather: WEATHERS.SUNNY,
    timeOfDay: 0.22,
  };
}

export function getSeasonDefinition(seasonIndex) {
  return SEASONS[((seasonIndex % SEASONS.length) + SEASONS.length) % SEASONS.length];
}

export function getSeasonDemandBonus(seasonIndex, cropId) {
  const season = getSeasonDefinition(seasonIndex);
  return season.featuredCropId === cropId ? 1.4 : 1.0;
}

export function rollDailyWeather(season, rng) {
  const roll = rng();
  if (roll < season.rainChance) return WEATHERS.SHOWERS;
  if (roll < season.rainChance + season.frostChance) return WEATHERS.FROST;
  if (roll < season.rainChance + season.frostChance + 0.25) return WEATHERS.BREEZY;
  return WEATHERS.SUNNY;
}

export function advanceCalendarDay(calendar, rng) {
  let seasonChanged = false;
  let nextDay = calendar.day + 1;
  let nextSeasonIndex = calendar.seasonIndex;
  let nextYear = calendar.year;

  if (nextDay > SEASON_LENGTH_DAYS) {
    seasonChanged = true;
    nextDay = 1;
    nextSeasonIndex = (calendar.seasonIndex + 1) % SEASONS.length;
    if (nextSeasonIndex === 0) nextYear += 1;
  }

  const nextSeason = getSeasonDefinition(nextSeasonIndex);
  calendar.day = nextDay;
  calendar.seasonIndex = nextSeasonIndex;
  calendar.year = nextYear;
  calendar.totalDaysPlayed += 1;
  calendar.weather = rollDailyWeather(nextSeason, rng);
  calendar.timeOfDay = 0.18;

  return { seasonChanged, season: nextSeason, weather: calendar.weather };
}

/**
 * Returns phase name, warm/amber/cool overlay rgba, lantern glow alpha, and firefly visibility
 * for normalized timeOfDay in [0, 1).
 */
export function getDaylightLighting(timeOfDay) {
  const t = Math.max(0, Math.min(0.999, timeOfDay));
  if (t < 0.35) {
    return {
      phase: 'MORNING',
      tint: 'rgba(255, 240, 200, 0.08)',
      warmth: 0.1,
      coolness: 0,
      lanternGlow: 0.15,
      starsAlpha: 0,
    };
  }
  if (t < 0.65) {
    return {
      phase: 'MIDDAY',
      tint: 'rgba(255, 245, 215, 0.04)',
      warmth: 0.04,
      coolness: 0,
      lanternGlow: 0,
      starsAlpha: 0,
    };
  }
  if (t < 0.82) {
    const k = (t - 0.65) / 0.17;
    const alpha = (0.14 + k * 0.16).toFixed(3);
    return {
      phase: 'DUSK',
      tint: `rgba(242, 148, 56, ${alpha})`,
      warmth: 0.25 + k * 0.2,
      coolness: 0,
      lanternGlow: 0.55 + k * 0.35,
      starsAlpha: k * 0.3,
    };
  }
  const k = (t - 0.82) / 0.18;
  const alpha = (0.28 + k * 0.18).toFixed(3);
  return {
    phase: 'NIGHT',
    tint: `rgba(28, 42, 92, ${alpha})`,
    warmth: 0,
    coolness: 0.45,
    lanternGlow: 0.95,
    starsAlpha: 0.65 + k * 0.3,
  };
}
