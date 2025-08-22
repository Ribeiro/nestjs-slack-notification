import { Injectable, Logger } from "@nestjs/common";
import { WebClient } from "@slack/web-api";
import {
  SlackMessage,
  SlackChannel,
  SlackChannelValidationResult,
} from "../interfaces";
import {
  SlackConfigurationError,
  SlackChannelNotFoundError,
  SlackApiError,
} from "../exceptions";
import { DEFAULT_SLACK_CONFIG, SEVERITY_CONFIG } from "../constants";

@Injectable()
export class SlackService {
  private readonly client: WebClient;
  private readonly logger = new Logger(SlackService.name);
  private channelCache = new Map<string, SlackChannel>();
  private cacheExpiry = new Map<string, number>();

  constructor() {
    const token = process.env.SLACK_BOT_TOKEN;
    if (!token) {
      throw new SlackConfigurationError(
        "SLACK_BOT_TOKEN environment variable is required"
      );
    }

    this.client = new WebClient(token);
  }

  async sendMessage(
    channel: string,
    message: string,
    options?: Partial<SlackMessage>
  ): Promise<void> {
    this.validateInputs(channel, message);

    try {
      const validatedChannel = await this.validateAndGetChannel(channel);

      const payload = {
        channel: validatedChannel.id,
        text: message,
        username: options?.username || DEFAULT_SLACK_CONFIG.DEFAULT_USERNAME,
        icon_emoji: options?.icon_emoji || DEFAULT_SLACK_CONFIG.DEFAULT_ICON,
        ...(options?.blocks && { blocks: options.blocks }),
      };

      const result = await this.client.chat.postMessage(payload);

      if (!result.ok) {
        throw new SlackApiError(result.error || "Unknown API error");
      }

      this.logger.log(
        `Message sent to channel #${validatedChannel.name} successfully`
      );
    } catch (error) {
      const errorMessage = this.getErrorMessage(error);
      this.logger.error(
        `Failed to send message to channel ${channel}: ${errorMessage}`
      );
      throw error;
    }
  }

  async sendAlert(
    channel: string,
    message: string,
    severity: keyof typeof SEVERITY_CONFIG = "info"
  ): Promise<void> {
    const config = SEVERITY_CONFIG[severity];
    const formattedMessage = `${config.emoji} *${severity.toUpperCase()}*: ${message}`;

    await this.sendMessage(channel, formattedMessage);
  }

  async sendFormattedMessage(
    channel: string,
    title: string,
    details: Record<string, any>,
    color?: string
  ): Promise<void> {
    const fields = Object.entries(details).map(([key, value]) => ({
      type: "mrkdwn" as const,
      text: `*${key}:*\n${value}`,
    }));

    const blocks = [
      {
        type: "header" as const,
        text: {
          type: "plain_text" as const,
          text: title,
        },
      },
      {
        type: "section" as const,
        fields: fields,
      },
    ];

    await this.sendMessage(channel, title, { blocks });
  }

  async sendRichMessage(
    channel: string,
    title: string,
    message: string,
    color: string = "#36a64f",
    fields?: Array<{ title: string; value: string; short?: boolean }>
  ): Promise<void> {
    const blocks: any[] = [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${title}*\n${message}`,
        },
      },
    ];

    if (fields && fields.length > 0) {
      const fieldBlocks = fields.map((field) => ({
        type: "mrkdwn" as const,
        text: `*${field.title}:*\n${field.value}`,
      }));

      for (let i = 0; i < fieldBlocks.length; i += 2) {
        blocks.push({
          type: "section",
          fields: fieldBlocks.slice(i, i + 2),
        });
      }
    }

    await this.sendMessage(channel, title, { blocks });
  }

  async validateChannel(
    channelInput: string
  ): Promise<SlackChannelValidationResult> {
    try {
      const channel = await this.validateAndGetChannel(channelInput);
      return { isValid: true, channel };
    } catch (error) {
      return {
        isValid: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  async listAvailableChannels(): Promise<SlackChannel[]> {
    try {
      const [publicChannels, privateChannels] = await Promise.all([
        this.client.conversations.list({
          types: "public_channel",
          exclude_archived: true,
        }),
        this.client.conversations.list({
          types: "private_channel",
          exclude_archived: true,
        }),
      ]);

      const channels = [
        ...(publicChannels.channels || []),
        ...(privateChannels.channels || []),
      ].map((channel) => ({
        id: channel.id!,
        name: channel.name!,
        is_channel: channel.is_channel!,
        is_private: channel.is_private!,
      }));

      this.logger.log(`Found ${channels.length} available channels`);
      return channels;
    } catch (error) {
      const errorMessage = this.getErrorMessage(error);
      this.logger.error(`Failed to list channels: ${errorMessage}`);
      throw new SlackApiError("Failed to retrieve channel list");
    }
  }

  private validateInputs(channel: string, message: string): void {
    if (!channel?.trim()) {
      throw new SlackChannelNotFoundError(
        "Channel is required and cannot be empty"
      );
    }

    if (!message?.trim()) {
      throw new SlackApiError("Message cannot be empty");
    }
  }

  private async validateAndGetChannel(
    channelInput: string
  ): Promise<SlackChannel> {
    const normalizedChannel = this.normalizeChannelName(channelInput);

    const cached = this.getCachedChannel(normalizedChannel);
    if (cached) {
      return cached;
    }

    try {
      const channel = await this.fetchChannelFromSlack(normalizedChannel);
      this.cacheChannel(normalizedChannel, channel);
      return channel;
    } catch (error) {
      const errorMessage = this.getErrorMessage(error);
      this.logger.error(
        `Channel validation failed for ${channelInput}: ${errorMessage}`
      );
      throw new SlackChannelNotFoundError(channelInput);
    }
  }

  private normalizeChannelName(channel: string): string {
    if (channel.match(/^[CG][A-Z0-9]+$/)) {
      return channel;
    }

    return channel.startsWith("#")
      ? channel.slice(1).toLowerCase()
      : channel.toLowerCase();
  }

  private getCachedChannel(channelName: string): SlackChannel | null {
    const channel = this.channelCache.get(channelName);
    const expiry = this.cacheExpiry.get(channelName);

    if (channel && expiry && Date.now() < expiry) {
      return channel;
    }

    this.channelCache.delete(channelName);
    this.cacheExpiry.delete(channelName);

    return null;
  }

  private cacheChannel(channelName: string, channel: SlackChannel): void {
    this.channelCache.set(channelName, channel);
    this.cacheExpiry.set(
      channelName,
      Date.now() + DEFAULT_SLACK_CONFIG.CACHE_TTL
    );
  }

  // src/services/slack.service.ts
  private async fetchChannelFromSlack(
    channelName: string
  ): Promise<SlackChannel> {
    const originalInput = channelName;

    // Verificar se o INPUT ORIGINAL é um ID (antes da normalização)
    if (originalInput.match(/^[CG][A-Z0-9]+$/)) {
      console.log("🔍 Detected as channel ID, trying conversations.info");
      try {
        // Usar o input original (com maiúsculas) para a API
        const result = await this.client.conversations.info({
          channel: originalInput,
        });
        if (result.ok && result.channel) {
          console.log("✅ Found channel by ID");
          return {
            id: result.channel.id!,
            name: result.channel.name!,
            is_channel: result.channel.is_channel!,
            is_private: result.channel.is_private!,
          };
        }
      } catch (error) {
        console.log(
          "❌ conversations.info failed:",
          this.getErrorMessage(error)
        );
        // Se falhar, continua para busca por nome
      }
    }

    console.log("📋 Searching by name using conversations.list");
    // Buscar por nome usando channelName normalizado
    const [publicChannels, privateChannels] = await Promise.all([
      this.client.conversations.list({
        types: "public_channel",
        exclude_archived: true,
      }),
      this.client.conversations.list({
        types: "private_channel",
        exclude_archived: true,
      }),
    ]);

    const allChannels = [
      ...(publicChannels.channels || []),
      ...(privateChannels.channels || []),
    ];

    const channel = allChannels.find(
      (ch) => ch.name?.toLowerCase() === channelName
    );

    if (!channel) {
      throw new Error(`Channel '${originalInput}' not found`);
    }

    return {
      id: channel.id!,
      name: channel.name!,
      is_channel: channel.is_channel!,
      is_private: channel.is_private!,
    };
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    if (typeof error === "string") {
      return error;
    }

    if (error && typeof error === "object" && "message" in error) {
      return String((error as any).message);
    }

    return "Unknown error occurred";
  }
}
