# **NestJS Slack Notification**

<div align="center">

[![npm version](https://badge.fury.io/js/%40your-org%2Fnestjs-slack-notification.svg)](https://badge.fury.io/js/%40your-org%2Fnestjs-slack-notification)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/NestJS-Compatible-red.svg)](https://nestjs.com/)

Uma biblioteca flexível e robusta para envio de notificações Slack em aplicações NestJS.

[Instalação](#instalação) • [Configuração](#configuração) • [Uso](#uso) • [API](#api-reference) • [Exemplos](#exemplos)

</div>

---

## **✨ Funcionalidades**

- 🚀 **Fácil integração** com projetos NestJS existentes
- 📱 **Múltiplos tipos de mensagem** (simples, formatadas, alertas, rich messages)
- 🔒 **Validação automática** de canais antes do envio
- ⚡ **Cache inteligente** de canais para melhor performance
- 🎯 **Suporte completo** a IDs e nomes de canais
- 🛡️ **Tratamento robusto** de erros e rate limiting
- 📊 **TypeScript** com tipagem completa
- 🧪 **100% testado** com Jest

---

## **📦 Instalação**

```bash
# npm
npm install @your-org/nestjs-slack-notification @slack/web-api

# yarn
yarn add @your-org/nestjs-slack-notification @slack/web-api

# pnpm
pnpm add @your-org/nestjs-slack-notification @slack/web-api
```

---

## **⚙️ Configuração**

### **1. Configuração no Slack**

1. Acesse https://api.slack.com/apps
2. Clique em **"Create New App"** → **"From scratch"**
3. Escolha um nome e workspace
4. Vá em **"OAuth & Permissions"**
5. Adicione os seguintes **Bot Token Scopes**:
   ```
   chat:write          # Enviar mensagens
   channels:read       # Listar canais públicos
   groups:read         # Listar canais privados
   ```
6. Clique em **"Install to Workspace"**
7. Copie o **Bot User OAuth Token** (começa com `xoxb-`)

### **2. Variáveis de Ambiente**

```env
# .env
SLACK_BOT_TOKEN=xoxb-your-bot-token-here
```

### **3. Configuração no NestJS**

#### **Módulo Global (Recomendado)**

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { SlackModule } from '@your-org/nestjs-slack-notification';

@Module({
  imports: [
    SlackModule.forRoot({ isGlobal: true }),
    // ... outros módulos
  ],
})
export class AppModule {}
```

#### **Módulo por Feature**

```typescript
// feature.module.ts
import { Module } from '@nestjs/common';
import { SlackModule } from '@your-org/nestjs-slack-notification';

@Module({
  imports: [SlackModule.forFeature()],
  // ...
})
export class FeatureModule {}
```

---

## **🚀 Uso**

### **Injeção do Serviço**

```typescript
import { Injectable } from '@nestjs/common';
import { SlackService } from '@your-org/nestjs-slack-notification';

@Injectable()
export class NotificationService {
  constructor(private readonly slackService: SlackService) {}

  async notifyTeam() {
    await this.slackService.sendMessage('general', 'Hello from NestJS! 👋');
  }
}
```

### **Exemplos Básicos**

#### **Mensagem Simples**

```typescript
// Enviar para canal por nome
await this.slackService.sendMessage('general', 'Deploy realizado com sucesso! 🚀');

// Enviar para canal por ID
await this.slackService.sendMessage('C1234567890', 'Mensagem importante');

// Com opções customizadas
await this.slackService.sendMessage('alerts', 'Sistema online', {
  username: 'Monitor Bot',
  icon_emoji: ':white_check_mark:',
});
```

#### **Alertas com Severidade**

```typescript
// Alerta de informação
await this.slackService.sendAlert('dev-team', 'Build iniciado', 'info');

// Alerta de aviso
await this.slackService.sendAlert('ops', 'CPU acima de 80%', 'warning');

// Alerta de erro
await this.slackService.sendAlert('critical', 'Falha na conexão com DB', 'error');

// Alerta de sucesso
await this.slackService.sendAlert('deployments', 'Deploy concluído', 'success');
```

#### **Mensagens Formatadas**

```typescript
await this.slackService.sendFormattedMessage(
  'reports', 
  '📊 Relatório Diário',
  {
    'Usuários Ativos': '1,234',
    'Vendas': 'R$ 12.345,67',
    'Conversão': '3.4%',
    'Status': 'Online'
  }
);
```

#### **Mensagens Ricas**

```typescript
await this.slackService.sendRichMessage(
  'sales',
  '💰 Nova Venda',
  'Uma nova venda foi realizada no e-commerce',
  '#36a64f',
  [
    { title: 'Cliente', value: 'João Silva', short: true },
    { title: 'Valor', value: 'R$ 299,90', short: true },
    { title: 'Produto', value: 'Smartphone XYZ', short: false },
    { title: 'Método', value: 'Cartão de Crédito', short: true }
  ]
);
```

---

## **📋 Exemplos Práticos**

### **Sistema de Monitoramento**

```typescript
@Injectable()
export class MonitoringService {
  constructor(private readonly slackService: SlackService) {}

  async checkSystemHealth() {
    try {
      // Verificar saúde do sistema
      const health = await this.performHealthCheck();
      
      if (health.status === 'healthy') {
        await this.slackService.sendAlert('monitoring', 'Sistema operando normalmente', 'success');
      } else {
        await this.slackService.sendFormattedMessage(
          'alerts',
          '⚠️ Problemas Detectados',
          {
            'CPU': `${health.cpu}%`,
            'Memória': `${health.memory}%`,
            'Disco': `${health.disk}%`,
            'Última Verificação': new Date().toLocaleString()
          }
        );
      }
    } catch (error) {
      await this.slackService.sendAlert('critical', `Erro no monitoramento: ${error.message}`, 'error');
    }
  }
}
```

### **Notificações de E-commerce**

```typescript
@Injectable()
export class OrderService {
  constructor(private readonly slackService: SlackService) {}

  async processOrder(orderData: CreateOrderDto) {
    try {
      const order = await this.createOrder(orderData);

      // Notificar equipe de vendas
      await this.slackService.sendRichMessage(
        'sales',
        '🛒 Novo Pedido',
        `Pedido #${order.id} criado com sucesso`,
        '#2eb886',
        [
          { title: 'Cliente', value: order.customer.name, short: true },
          { title: 'Total', value: `R$ ${order.total.toFixed(2)}`, short: true },
          { title: 'Itens', value: `${order.items.length}`, short: true },
          { title: 'Status', value: order.status, short: true }
        ]
      );

      return order;
    } catch (error) {
      await this.slackService.sendAlert('ops', `Falha ao processar pedido: ${error.message}`, 'error');
      throw error;
    }
  }
}
```

### **CI/CD Integration**

```typescript
@Injectable()
export class DeploymentService {
  constructor(private readonly slackService: SlackService) {}

  async notifyDeploymentStart(version: string, environment: string) {
    await this.slackService.sendFormattedMessage(
      'deployments',
      '🚀 Deploy Iniciado',
      {
        'Versão': version,
        'Ambiente': environment,
        'Iniciado por': process.env.USER || 'Sistema',
        'Timestamp': new Date().toISOString()
      }
    );
  }

  async notifyDeploymentSuccess(version: string, environment: string, duration: number) {
    await this.slackService.sendAlert(
      'deployments',
      `Deploy ${version} para ${environment} concluído em ${duration}s`,
      'success'
    );
  }

  async notifyDeploymentFailure(version: string, environment: string, error: string) {
    await this.slackService.sendRichMessage(
      'critical',
      '🔥 Deploy Falhou',
      `Falha no deploy ${version} para ${environment}`,
      '#ff0000',
      [
        { title: 'Versão', value: version, short: true },
        { title: 'Ambiente', value: environment, short: true },
        { title: 'Erro', value: error.substring(0, 100), short: false }
      ]
    );
  }
}
```

---

## **📚 API Reference**

### **SlackService**

#### **sendMessage(channel, message, options?)**
Envia uma mensagem simples para um canal.

```typescript
await slackService.sendMessage('general', 'Hello World', {
  username: 'Custom Bot',
  icon_emoji: ':robot_face:',
  blocks: [...] // Slack blocks para formatação avançada
});
```

#### **sendAlert(channel, message, severity?)**
Envia um alerta com nível de severidade.

```typescript
await slackService.sendAlert('alerts', 'Sistema indisponível', 'error');
// Severidades: 'info' | 'warning' | 'error' | 'success'
```

#### **sendFormattedMessage(channel, title, details, color?)**
Envia uma mensagem formatada com campos estruturados.

```typescript
await slackService.sendFormattedMessage('reports', 'Relatório', {
  'Métrica 1': 'Valor 1',
  'Métrica 2': 'Valor 2'
});
```

#### **sendRichMessage(channel, title, message, color?, fields?)**
Envia uma mensagem rica com campos customizados.

```typescript
await slackService.sendRichMessage('channel', 'Título', 'Mensagem', '#36a64f', [
  { title: 'Campo', value: 'Valor', short: true }
]);
```

#### **validateChannel(channel)**
Valida se um canal existe e está acessível.

```typescript
const result = await slackService.validateChannel('general');
if (result.isValid) {
  console.log('Canal encontrado:', result.channel);
} else {
  console.log('Erro:', result.error);
}
```

#### **listAvailableChannels()**
Lista todos os canais disponíveis (públicos e privados).

```typescript
const channels = await slackService.listAvailableChannels();
channels.forEach(channel => {
  console.log(`${channel.name} (${channel.is_private ? 'privado' : 'público'})`);
});
```

---

## **🔧 Configuração Avançada**

### **Múltiplos Canais por Ambiente**

```typescript
// config/slack.config.ts
export const slackConfig = {
  channels: {
    development: {
      alerts: 'dev-alerts',
      deployments: 'dev-deployments',
    },
    production: {
      alerts: 'prod-alerts',
      deployments: 'prod-deployments',
    }
  }
};

// notification.service.ts
@Injectable()
export class NotificationService {
  constructor(private readonly slackService: SlackService) {}

  private getChannel(type: string): string {
    const env = process.env.NODE_ENV || 'development';
    return slackConfig.channels[env][type];
  }

  async sendAlert(message: string, severity: string) {
    const channel = this.getChannel('alerts');
    await this.slackService.sendAlert(channel, message, severity);
  }
}
```

### **Rate Limiting Personalizado**

Para evitar spam em desenvolvimento, você pode criar um wrapper:

```typescript
@Injectable()
export class ThrottledSlackService {
  private lastSent = new Map<string, number>();
  private readonly THROTTLE_MS = 5000; // 5 segundos

  constructor(private readonly slackService: SlackService) {}

  async sendMessage(channel: string, message: string) {
    const key = `${channel}:${message}`;
    const now = Date.now();
    const lastSent = this.lastSent.get(key);

    if (lastSent && (now - lastSent) < this.THROTTLE_MS) {
      console.log('Message throttled');
      return;
    }

    this.lastSent.set(key, now);
    return this.slackService.sendMessage(channel, message);
  }
}
```

---

## **🧪 Testes**

A biblioteca inclui testes abrangentes. Para executar em seu projeto:

```bash
# Executar testes
npm test

# Executar com cobertura
npm run test:cov

# Executar em modo watch
npm run test:watch
```

### **Testando em Sua Aplicação**

```typescript
// notification.service.spec.ts
import { Test } from '@nestjs/testing';
import { SlackService } from '@your-org/nestjs-slack-notification';

describe('NotificationService', () => {
  let slackService: jest.Mocked<SlackService>;

  beforeEach(async () => {
    const mockSlackService = {
      sendMessage: jest.fn(),
      sendAlert: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: SlackService,
          useValue: mockSlackService,
        },
      ],
    }).compile();

    slackService = module.get(SlackService);
  });

  it('should send notification', async () => {
    await service.notifySuccess();
    
    expect(slackService.sendAlert).toHaveBeenCalledWith(
      'general',
      'Operation completed',
      'success'
    );
  });
});
```

---

## **❗ Tratamento de Erros**

A biblioteca lança exceções específicas que você pode capturar:

```typescript
import { 
  SlackConfigurationError, 
  SlackChannelNotFoundError, 
  SlackApiError 
} from '@your-org/nestjs-slack-notification';

try {
  await this.slackService.sendMessage('invalid-channel', 'test');
} catch (error) {
  if (error instanceof SlackChannelNotFoundError) {
    console.log('Canal não encontrado:', error.message);
  } else if (error instanceof SlackApiError) {
    console.log('Erro da API Slack:', error.message);
  } else if (error instanceof SlackConfigurationError) {
    console.log('Erro de configuração:', error.message);
  }
}
```

---

## **📈 Boas Práticas**

### **1. Use Canais Específicos por Tipo**
```typescript
// ✅ Bom
await slackService.sendAlert('critical-alerts', message, 'error');
await slackService.sendMessage('deployments', deployMessage);

// ❌ Evitar
await slackService.sendMessage('general', criticalError);
```

### **2. Trate Erros Graciosamente**
```typescript
try {
  await slackService.sendAlert('alerts', message, 'error');
} catch (error) {
  // Log local como fallback
  this.logger.error('Failed to send Slack notification', error);
}
```

### **3. Use Validação em Canais Dinâmicos**
```typescript
const channelValidation = await slackService.validateChannel(userChannel);
if (channelValidation.isValid) {
  await slackService.sendMessage(userChannel, message);
} else {
  throw new BadRequestException('Canal inválido');
}
```

---

## **🤝 Contribuição**

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/amazing-feature`)
3. Commit suas mudanças (`git commit -m 'Add amazing feature'`)
4. Push para a branch (`git push origin feature/amazing-feature`)
5. Abra um Pull Request

### **Desenvolvimento Local**

```bash
# Clonar o repositório
git clone https://github.com/your-org/nestjs-slack-notification.git
cd nestjs-slack-notification

# Instalar dependências
yarn install

# Executar testes
yarn test

# Build
yarn build
```

---

## **📄 Licença**

Este projeto está licenciado sob a Licença MIT - veja o arquivo [LICENSE](LICENSE) para detalhes.

---

## **🔗 Links Úteis**

- [Documentação do Slack API](https://api.slack.com/)
- [NestJS Documentation](https://nestjs.com/)
- [Block Kit Builder](https://app.slack.com/block-kit-builder) - Para criar blocos customizados
- [Slack App Management](https://api.slack.com/apps) - Gerenciar seus apps Slack

---

<div align="center">

**Desenvolvido com ❤️ para a comunidade NestJS**

[⬆ Voltar ao topo](#nestjs-slack-notification)

</div>