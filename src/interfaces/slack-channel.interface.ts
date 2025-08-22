export interface SlackChannel {
  id: string;
  name: string;
  is_channel: boolean;
  is_private: boolean;
}

export interface SlackChannelValidationResult {
  isValid: boolean;
  channel?: SlackChannel;
  error?: string;
}