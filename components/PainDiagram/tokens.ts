// Design tokens from the approved Claude Artifact (Pain Diagram Prototype v2).

export const colors = {
  page: '#ECEDF1',
  bezel: '#15161C',
  surface: '#FFFFFF',
  surfaceSubtle: '#F6F7F9',     // body card
  surfaceMuted: '#F1F2F5',      // icon buttons, tags
  surfaceMutedHover: '#E4E6EB',
  tabTrack: '#E8E9EE',

  primary: '#008FA0',
  primaryDark: '#007A89',       // primary hover / pressed
  primaryText: '#00707D',       // teal text on white (AA)
  primarySoft: '#F0F8F9',       // selected option background
  successSoft: '#E5F4F6',

  text: '#1A1A2E',
  textBody: '#3F4250',
  textMuted: '#5B5E6B',
  checkboxOff: '#9A9DA8',

  divider: '#E6E7EB',
  borderCard: '#E1E2E7',
  borderListCard: '#E3E5EC',
  borderControl: '#DCDDE3',
  borderInput: '#C9CBD3',

  error: '#B42318',
  errorHover: '#9A1C13',
  errorBorder: '#E4B4AE',
  errorSoft: '#FDECEA',

  bodyBase: '#E0E1E7',
  bodyHover: '#C9CBD5',
  bodySelected: '#2F6FD0',      // 3.7:1 against the unmarked body

  toast: '#1F2130',
  toastIcon: '#7CC4A4',
  countBadge: '#5B5E6B',
  scrim: 'rgba(22, 24, 40, 0.45)',
  sliderTrack: '#E6E7EB',
  sliderThumbBorder: '#B8BAC2',
};

export const severityColor = { Mild: '#109E5C', Moderate: '#E8A33D', Severe: '#D92D20' } as const;

export const radius = { control: 8, card: 10, panel: 14, dialog: 16, frame: 44, screen: 34, pill: 25 };

export const shadow = {
  frame: '0 30px 60px -20px rgba(20, 22, 40, 0.35)',
  tab: '0 1px 2px rgba(20, 22, 40, 0.15)',
  footer: '0 -6px 16px -10px rgba(20, 22, 40, 0.18)',
  dialog: '0 20px 40px rgba(0, 0, 0, 0.2)',
  toast: '0 10px 24px rgba(0, 0, 0, 0.2)',
  floating: '0 4px 12px rgba(20, 22, 40, 0.12)',
  thumb: '0 1px 3px rgba(20, 22, 40, 0.2)',
};

export const font = { family: 'Roboto, system-ui, sans-serif' };
