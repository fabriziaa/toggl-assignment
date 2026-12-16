import { createTheme, type MantineColorsTuple } from '@mantine/core';

// Palette sampled from Toggl's web app. Light-mode buttons use shade 6, Toggl's light accent.
export const T = {
  sidebar: '#000000',
  bg: '#1C1A1C',
  bgDeep: '#131213',
  surface: '#242224',
  raised: '#2E2B2D',
  border: '#3C393B',
  borderStrong: '#575456',
  muted: '#827F81',
  text: '#FFFFFF',
  textDim: '#B3B0B2',
  pink: '#C282B9',
  pinkBright: '#EC85FE',
  pinkBg: '#371F34',
  pinkBorder: '#42243E',
  planBg: '#2C2048',
  planText: '#AE91F0',
  eventBg: '#1E2840',
  eventText: '#8CA3DD',
  warn: '#E6C46A',
  warnBg: '#3A3121',
};

const pink: MantineColorsTuple = [
  '#FBF1F9',
  '#F1DCEC',
  '#E3BCDB',
  '#D49FCB',
  '#C987BF',
  '#C282B9',
  '#A84C9D',
  '#8A5282',
  '#6B3E65',
  '#371F34',
];

const dark: MantineColorsTuple = [
  '#FFFFFF',
  '#D6D4D5',
  '#B3B0B2',
  '#827F81',
  '#3C393B',
  '#2E2B2D',
  '#242224',
  '#1C1A1C',
  '#131213',
  '#000000',
];

const font = 'Inter, ui-sans-serif, system-ui, sans-serif';

export const theme = createTheme({
  primaryColor: 'pink',
  primaryShade: { light: 6, dark: 5 },
  autoContrast: true,
  luminanceThreshold: 0.35,
  colors: { pink, dark },
  fontFamily: font,
  headings: { fontFamily: font, fontWeight: '600' },
  defaultRadius: 'md',
  radius: { xs: '4px', sm: '6px', md: '8px', lg: '12px', xl: '16px' },
  fontSizes: { xs: '11px', sm: '12px', md: '14px', lg: '16px', xl: '22px' },
});
