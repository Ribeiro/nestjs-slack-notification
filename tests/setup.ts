import 'reflect-metadata';

process.env.SLACK_BOT_TOKEN = 'xoxb-test-token-123456789';

const originalConsole = global.console;

beforeEach(() => {
  process.env.SLACK_BOT_TOKEN = 'xoxb-test-token-123456789';
  
  global.console = {
    ...originalConsole,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
});

afterAll(() => {
  global.console = originalConsole;
});