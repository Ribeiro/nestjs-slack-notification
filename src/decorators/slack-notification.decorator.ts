import { SetMetadata } from '@nestjs/common';

export const SLACK_NOTIFICATION_METADATA = 'slack:notification';

export interface SlackNotificationOptions {
  channel: string;
  message?: string;
  severity?: 'info' | 'warning' | 'error' | 'success';
  enabled?: boolean;
}

export const SlackNotification = (options: SlackNotificationOptions) =>
  SetMetadata(SLACK_NOTIFICATION_METADATA, options);