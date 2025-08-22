// tests/slack.service.spec.ts
import { Test, TestingModule } from "@nestjs/testing";
import { SlackService } from "../src/services/slack.service";
import { WebClient } from "@slack/web-api";
import {
  SlackConfigurationError,
  SlackChannelNotFoundError,
  SlackApiError,
} from "../src/exceptions";

// Mock do @slack/web-api
jest.mock("@slack/web-api");

describe("SlackService", () => {
  let service: SlackService;
  let mockWebClient: {
    chat: {
      postMessage: jest.MockedFunction<any>;
    };
    conversations: {
      list: jest.MockedFunction<any>;
      info: jest.MockedFunction<any>;
    };
  };

  const mockToken = "xoxb-test-token-123456789";

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks();

    // Mock da variável de ambiente
    process.env.SLACK_BOT_TOKEN = mockToken;

    // Setup do mock do WebClient
    mockWebClient = {
      chat: {
        postMessage: jest.fn(),
      },
      conversations: {
        list: jest.fn(),
        info: jest.fn(),
      },
    };

    (WebClient as jest.MockedClass<typeof WebClient>).mockImplementation(
      () => mockWebClient as any
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [SlackService],
    }).compile();

    service = module.get<SlackService>(SlackService);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe("Constructor", () => {
    it("should create service successfully with valid token", () => {
      expect(service).toBeDefined();
      expect(WebClient).toHaveBeenCalledWith(mockToken);
    });

    it("should throw SlackConfigurationError when token is missing", () => {
      delete process.env.SLACK_BOT_TOKEN;

      expect(() => {
        new SlackService();
      }).toThrow(SlackConfigurationError);
    });
  });

  describe("sendMessage", () => {
    const mockChannel = {
      id: "C1234567890",
      name: "general",
      is_channel: true,
      is_private: false,
    };

    beforeEach(() => {
      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [mockChannel],
      });

      mockWebClient.chat.postMessage.mockResolvedValue({
        ok: true,
        ts: "1234567890.123456",
      });
    });

    it("should send message successfully", async () => {
      await service.sendMessage("general", "Hello World");

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith({
        channel: mockChannel.id,
        text: "Hello World",
        username: "App Bot",
        icon_emoji: ":robot_face:",
      });
    });

    it("should send message with custom options", async () => {
      const options = {
        username: "Custom Bot",
        icon_emoji: ":custom:",
      };

      await service.sendMessage("general", "Hello World", options);

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith({
        channel: mockChannel.id,
        text: "Hello World",
        username: "Custom Bot",
        icon_emoji: ":custom:",
      });
    });

    it("should send message with blocks", async () => {
      const blocks = [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: "Hello *World*",
          },
        },
      ];

      await service.sendMessage("general", "Hello World", { blocks });

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith({
        channel: mockChannel.id,
        text: "Hello World",
        username: "App Bot",
        icon_emoji: ":robot_face:",
        blocks,
      });
    });

    it("should throw error when channel is empty", async () => {
      await expect(service.sendMessage("", "Hello World")).rejects.toThrow(
        SlackChannelNotFoundError
      );
    });

    it("should throw error when message is empty", async () => {
      await expect(service.sendMessage("general", "")).rejects.toThrow(
        SlackApiError
      );
    });

    it("should throw error when Slack API returns error", async () => {
      mockWebClient.chat.postMessage.mockResolvedValue({
        ok: false,
        error: "channel_not_found",
      });

      await expect(
        service.sendMessage("general", "Hello World")
      ).rejects.toThrow(SlackApiError);
    });

    it("should handle channel validation failure", async () => {
      // Mock empty channel list for both public and private
      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [],
      });

      await expect(
        service.sendMessage("nonexistent", "Hello World")
      ).rejects.toThrow(SlackChannelNotFoundError);
    });
  });

  describe("sendAlert", () => {
    beforeEach(() => {
      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [
          {
            id: "C1234567890",
            name: "general",
            is_channel: true,
            is_private: false,
          },
        ],
      });

      mockWebClient.chat.postMessage.mockResolvedValue({
        ok: true,
        ts: "1234567890.123456",
      });
    });

    it("should send info alert", async () => {
      await service.sendAlert("general", "Test message", "info");

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          text: ":information_source: *INFO*: Test message",
        })
      );
    });

    it("should send warning alert", async () => {
      await service.sendAlert("general", "Warning message", "warning");

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          text: ":warning: *WARNING*: Warning message",
        })
      );
    });

    it("should send error alert", async () => {
      await service.sendAlert("general", "Error occurred", "error");

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          text: ":rotating_light: *ERROR*: Error occurred",
        })
      );
    });

    it("should send success alert", async () => {
      await service.sendAlert("general", "Success message", "success");

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          text: ":white_check_mark: *SUCCESS*: Success message",
        })
      );
    });

    it("should default to info severity", async () => {
      await service.sendAlert("general", "Default message");

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          text: ":information_source: *INFO*: Default message",
        })
      );
    });
  });

  describe("validateChannel", () => {
    it("should return valid result for existing channel", async () => {
      const mockChannel = {
        id: "C1234567890",
        name: "general",
        is_channel: true,
        is_private: false,
      };

      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [mockChannel],
      });

      const result = await service.validateChannel("general");

      expect(result.isValid).toBe(true);
      expect(result.channel).toEqual(mockChannel);
    });

    it("should return invalid result for non-existing channel", async () => {
      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [],
      });

      const result = await service.validateChannel("nonexistent");

      expect(result.isValid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("should validate channel by ID", async () => {
      const mockChannel = {
        id: "C1234567890",
        name: "general",
        is_channel: true,
        is_private: false,
      };

      jest.clearAllMocks();

      // Mock com tipagem correta
      mockWebClient.conversations.info.mockImplementation((args: any) => {
        console.log("🔍 conversations.info called with:", JSON.stringify(args));
        return Promise.resolve({
          ok: true,
          channel: mockChannel,
        });
      });

      mockWebClient.conversations.list.mockImplementation((args: any) => {
        console.log("📋 conversations.list called with:", JSON.stringify(args));
        return Promise.resolve({
          ok: true,
          channels: [mockChannel],
        });
      });

      console.log("🚀 Starting validation for: C1234567890");
      const result = await service.validateChannel("C1234567890");
      console.log("✅ Final result:", JSON.stringify(result, null, 2));

      expect(result.isValid).toBe(true);
    });
  });

  describe("listAvailableChannels", () => {
    it("should return list of channels", async () => {
      const mockPublicChannels = [
        {
          id: "C1234567890",
          name: "general",
          is_channel: true,
          is_private: false,
        },
      ];

      const mockPrivateChannels = [
        {
          id: "G0987654321",
          name: "private-channel",
          is_channel: false,
          is_private: true,
        },
      ];

      mockWebClient.conversations.list
        .mockResolvedValueOnce({
          ok: true,
          channels: mockPublicChannels,
        })
        .mockResolvedValueOnce({
          ok: true,
          channels: mockPrivateChannels,
        });

      const result = await service.listAvailableChannels();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        id: "C1234567890",
        name: "general",
        is_channel: true,
        is_private: false,
      });
      expect(result[1]).toEqual({
        id: "G0987654321",
        name: "private-channel",
        is_channel: false,
        is_private: true,
      });
    });

    it("should handle API errors", async () => {
      mockWebClient.conversations.list.mockRejectedValue(
        new Error("API Error")
      );

      await expect(service.listAvailableChannels()).rejects.toThrow(
        SlackApiError
      );
    });
  });

  describe("Channel Caching", () => {
    const mockChannel = {
      id: "C1234567890",
      name: "general",
      is_channel: true,
      is_private: false,
    };

    beforeEach(() => {
      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [mockChannel],
      });

      mockWebClient.chat.postMessage.mockResolvedValue({
        ok: true,
        ts: "1234567890.123456",
      });
    });

    it("should cache channel after first validation", async () => {
      // First call - should make API request
      await service.sendMessage("general", "First message");
      expect(mockWebClient.conversations.list).toHaveBeenCalledTimes(2); // public + private

      // Reset call count
      mockWebClient.conversations.list.mockClear();

      // Second call - should use cache
      await service.sendMessage("general", "Second message");
      expect(mockWebClient.conversations.list).not.toHaveBeenCalled();
    });
  });

  describe("sendFormattedMessage", () => {
    beforeEach(() => {
      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [
          {
            id: "C1234567890",
            name: "general",
            is_channel: true,
            is_private: false,
          },
        ],
      });

      mockWebClient.chat.postMessage.mockResolvedValue({
        ok: true,
        ts: "1234567890.123456",
      });
    });

    it("should send formatted message with blocks", async () => {
      const details = {
        field1: "value1",
        field2: "value2",
      };

      await service.sendFormattedMessage("general", "Test Title", details);

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          blocks: expect.arrayContaining([
            expect.objectContaining({
              type: "header",
              text: {
                type: "plain_text",
                text: "Test Title",
              },
            }),
            expect.objectContaining({
              type: "section",
              fields: expect.arrayContaining([
                {
                  type: "mrkdwn",
                  text: "*field1:*\nvalue1",
                },
                {
                  type: "mrkdwn",
                  text: "*field2:*\nvalue2",
                },
              ]),
            }),
          ]),
        })
      );
    });
  });

  describe("sendRichMessage", () => {
    beforeEach(() => {
      mockWebClient.conversations.list.mockResolvedValue({
        ok: true,
        channels: [
          {
            id: "C1234567890",
            name: "general",
            is_channel: true,
            is_private: false,
          },
        ],
      });

      mockWebClient.chat.postMessage.mockResolvedValue({
        ok: true,
        ts: "1234567890.123456",
      });
    });

    it("should send rich message with fields", async () => {
      const fields = [
        { title: "Field 1", value: "Value 1", short: true },
        { title: "Field 2", value: "Value 2", short: false },
      ];

      await service.sendRichMessage(
        "general",
        "Rich Title",
        "Rich message content",
        "#36a64f",
        fields
      );

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          blocks: expect.arrayContaining([
            expect.objectContaining({
              type: "section",
              text: {
                type: "mrkdwn",
                text: "*Rich Title*\nRich message content",
              },
            }),
          ]),
        })
      );
    });

    it("should send rich message without fields", async () => {
      await service.sendRichMessage(
        "general",
        "Simple Title",
        "Simple message content"
      );

      expect(mockWebClient.chat.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          blocks: [
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: "*Simple Title*\nSimple message content",
              },
            },
          ],
        })
      );
    });
  });

  describe("Error Handling", () => {
    it("should handle WebClient constructor errors", () => {
      delete process.env.SLACK_BOT_TOKEN;

      expect(() => {
        new SlackService();
      }).toThrow("SLACK_BOT_TOKEN environment variable is required");
    });

    it("should handle network errors gracefully", async () => {
      mockWebClient.conversations.list.mockRejectedValue(
        new Error("Network error")
      );

      await expect(service.sendMessage("general", "Test")).rejects.toThrow(
        SlackChannelNotFoundError
      );
    });
  });
});
