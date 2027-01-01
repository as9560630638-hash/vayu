export interface SakuraSceneConfig {
  dpr: [number, number];
  treeCount: number;
  canopyCardsPerTree: number;
  treeRecycleBehindMeters: number;
  treeVisibleSpanMeters: number;
  trackWidth: number;
  trackSpeed: number;
  fogColor: string;
  fogDensity: number;
  exposure: number;
  bloomThreshold: number;
  bloomIntensity: number;
  bloomRadius: number;
  godRayCount: number;
  sparkRate: number;
  petalCount: number;
  smokeCount: number;
  skyColors: {
    horizon: string;
    midBlush: string;
    zenith: string;
    sunCore: string;
  };
  curbColors: {
    red: string;
    white: string;
  };
  grassColors: {
    mutedDark: string;
    mutedLight: string;
  };
}

export const SCENE_CONFIG: SakuraSceneConfig = {
  dpr: [1, 1.5],
  treeCount: 40,
  canopyCardsPerTree: 14,
  treeRecycleBehindMeters: 22,
  treeVisibleSpanMeters: 250,
  trackWidth: 11.4,
  trackSpeed: 54,
  fogColor: '#f4dde1',
  fogDensity: 0.0065,
  exposure: 1.15,
  bloomThreshold: 0.88,
  bloomIntensity: 0.62,
  bloomRadius: 0.58,
  godRayCount: 7,
  sparkRate: 110,
  petalCount: 1000,
  smokeCount: 56,
  skyColors: {
    horizon: '#ffe2d1',
    midBlush: '#f7d6e0',
    zenith: '#9ec5e8',
    sunCore: '#fff6e6',
  },
  curbColors: {
    red: '#c8372d',
    white: '#eae6df',
  },
  grassColors: {
    mutedDark: '#5f7346',
    mutedLight: '#7c8a56',
  },
};
