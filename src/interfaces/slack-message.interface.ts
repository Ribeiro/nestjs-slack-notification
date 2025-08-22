export interface SlackMessage {
  text: string;
  username?: string;
  icon_emoji?: string;
  blocks?: any[];
}

export interface SlackAlert {
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  channel: string;
}

export interface SlackFormattedMessage {
  title: string;
  details: Record<string, any>;
  color?: string;
  channel: string;
}

export interface SlackRichMessage {
  title: string;
  message: string;
  color?: string;
  fields?: Array<{ title: string; value: string; short?: boolean }>;
  channel: string;
}