export const mockSlackChannel = {
  id: 'C1234567890',
  name: 'general',
  is_channel: true,
  is_private: false,
};

export const mockPrivateChannel = {
  id: 'G0987654321',
  name: 'private-channel',
  is_channel: false,
  is_private: true,
};

export const mockSlackMessage = {
  ok: true,
  ts: '1234567890.123456',
  channel: 'C1234567890',
  message: {
    text: 'Hello World',
    user: 'U1234567890',
  },
};

export const mockWebClientResponse = {
  ok: true,
  channels: [mockSlackChannel],
};

export const mockErrorResponse = {
  ok: false,
  error: 'channel_not_found',
};