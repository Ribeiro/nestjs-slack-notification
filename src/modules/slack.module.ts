import { Module, DynamicModule } from '@nestjs/common';
import { SlackService } from '../services';

export interface SlackModuleOptions {
  isGlobal?: boolean;
}

@Module({})
export class SlackModule {
  static forRoot(options: SlackModuleOptions = {}): DynamicModule {
    const module: DynamicModule = {
      module: SlackModule,
      providers: [SlackService],
      exports: [SlackService],
    };

    if (options.isGlobal) {
      return {
        ...module,
        global: true,
      };
    }

    return module;
  }

  static forFeature(): DynamicModule {
    return {
      module: SlackModule,
      providers: [SlackService],
      exports: [SlackService],
    };
  }
}