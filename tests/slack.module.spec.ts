// tests/slack.module.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { SlackModule } from '../src/modules/slack.module';
import { SlackService } from '../src/services/slack.service';

describe('SlackModule', () => {
  describe('forRoot', () => {
    it('should create module with SlackService', async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [SlackModule.forRoot()],
      }).compile();

      const slackService = module.get<SlackService>(SlackService);
      expect(slackService).toBeDefined();
      expect(slackService).toBeInstanceOf(SlackService);
    });

    it('should create global module when isGlobal is true', async () => {
      const moduleDefinition = SlackModule.forRoot({ isGlobal: true });
      expect(moduleDefinition.global).toBe(true);
    });

    it('should create non-global module when isGlobal is false', async () => {
      const moduleDefinition = SlackModule.forRoot({ isGlobal: false });
      expect(moduleDefinition.global).toBeUndefined();
    });
  });

  describe('forFeature', () => {
    it('should create feature module with SlackService', async () => {
      const module: TestingModule = await Test.createTestingModule({
        imports: [SlackModule.forFeature()],
      }).compile();

      const slackService = module.get<SlackService>(SlackService);
      expect(slackService).toBeDefined();
      expect(slackService).toBeInstanceOf(SlackService);
    });
  });
});