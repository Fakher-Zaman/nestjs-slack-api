import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SlackController } from './slack.controller';
import { SlackService, RagService } from './services';
import { SlackInstallation, ConversationLog } from './entities';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([SlackInstallation, ConversationLog])
  ],
  controllers: [SlackController],
  providers: [SlackService, RagService],
  exports: [SlackService, RagService],
})
export class SlackModule { }
