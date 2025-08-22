export const SLACK_MODULE_OPTIONS = 'SLACK_MODULE_OPTIONS';

export const DEFAULT_SLACK_CONFIG = {
  CACHE_TTL: 5 * 60 * 1000, // 5 minutes
  DEFAULT_USERNAME: 'App Bot',
  DEFAULT_ICON: ':robot_face:',
} as const;

export const SEVERITY_CONFIG = {
  info: { emoji: ':information_source:', color: '#36a64f' },
  warning: { emoji: ':warning:', color: '#ff9500' },
  error: { emoji: ':rotating_light:', color: '#ff0000' },
  success: { emoji: ':white_check_mark:', color: '#36a64f' },
} as const;