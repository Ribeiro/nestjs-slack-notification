export class SlackConfigurationError extends Error {
  constructor(message: string) {
    super(`Slack Configuration Error: ${message}`);
    this.name = 'SlackConfigurationError';
  }
}

export class SlackChannelNotFoundError extends Error {
  constructor(channel: string) {
    super(`Slack channel '${channel}' not found or bot doesn't have access`);
    this.name = 'SlackChannelNotFoundError';
  }
}

export class SlackApiError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(`Slack API Error: ${message}`);
    this.name = 'SlackApiError';
  }
}