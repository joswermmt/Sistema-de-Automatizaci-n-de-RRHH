import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { IaAnalisisService, IA_ANALISIS_QUEUE } from './ia-analisis.service';
import { IaAnalisisController } from './ia-analisis.controller';
import { IaAnalisisWorker } from './ia-analisis.worker';
import { IAProvider, MockIAProvider } from './providers/ia.provider';

@Module({
  imports: [
    BullModule.registerQueueAsync({
      name: IA_ANALISIS_QUEUE,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST', 'localhost'),
          port: configService.get<number>('REDIS_PORT', 6379),
          password: configService.get('REDIS_PASSWORD') || undefined,
        },
        defaultJobOptions: {
          removeOnComplete: 10,
          removeOnFail: 5,
        },
      }),
    }),
  ],
  controllers: [IaAnalisisController],
  providers: [
    IaAnalisisService,
    IaAnalisisWorker,
    {
      // Cambiar a AnthropicIAProvider cuando se configure ANTHROPIC_API_KEY
      provide: IAProvider,
      useClass: MockIAProvider,
    },
  ],
  exports: [IaAnalisisService],
})
export class IaAnalisisModule {}
