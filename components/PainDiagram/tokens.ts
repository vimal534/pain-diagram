// Design tokens, sampled from the approved green screens (December 2026).

export const colors = {
  page: '#ECEDF1',
  bezel: '#15161C',
  surface: '#FFFFFF',
  surfaceSubtle: '#F7F9F8',     // body card
  surfaceMuted: '#F0F1F4',      // icon buttons, tags
  surfaceMutedHover: '#E4E6EB',
  tabTrack: '#E9EAEE',

  primary: '#05A565',
  primaryDark: '#048A54',       // primary hover / pressed
  primaryText: '#05A565',       // titles, links and outlined buttons
  primaryDisabled: '#8DCEAC',   // main button before the answers are complete
  primarySoft: '#F1FAFB',       // selected option background
  successSoft: '#E6F6EF',

  text: '#2C2A35',
  textBody: '#3F4250',
  textMuted: '#6B6F7B',
  checkboxOff: '#8B8F9A',

  divider: '#E8E9EB',
  borderCard: '#E8E9EB',
  borderListCard: '#E3E5EC',
  borderControl: '#D7D9DD',
  borderInput: '#C9CBD3',

  error: '#B42318',
  errorHover: '#9A1C13',
  errorBorder: '#E4B4AE',
  errorSoft: '#FDECEA',

  warning: '#B45309',           // icon on the selection limit warning
  warningSoft: '#FFF6E0',
  warningBorder: '#F0C674',

  bodyBase: '#DEDEE3',
  bodyHover: '#C9CBD5',
  bodySelected: '#548FF0',      // marked area

  toast: '#1F2130',
  toastLink: '#7CC4F5',
  countBadge: '#D5D7DD',
  scrim: 'rgba(22, 24, 40, 0.45)',
  sliderTrack: '#E9E9EB',
  progressTrack: '#EDEFF5',
  stepNext: '#475569',
  grabber: '#D5D7DD',
  thumbBorder: '#D4D6DC',
};

export const severityColor = { Mild: '#109E5C', Moderate: '#F9C77A', Severe: '#D92D20' } as const;

export const radius = { control: 8, field: 6, card: 8, panel: 8, toast: 8, dialog: 16, frame: 44, screen: 34, pill: 25 };

export const shadow = {
  frame: '0 30px 60px -20px rgba(20, 22, 40, 0.35)',
  tab: '0 1px 2px rgba(20, 22, 40, 0.15)',
  footer: '0 -6px 16px -10px rgba(20, 22, 40, 0.18)',
  dialog: '0 20px 40px rgba(0, 0, 0, 0.2)',
  toast: '0 6px 16px rgba(0, 0, 0, 0.18)',
  thumb: '0 1px 4px rgba(20, 22, 40, 0.3)',
};

export const font = { family: 'Roboto, system-ui, sans-serif' };
