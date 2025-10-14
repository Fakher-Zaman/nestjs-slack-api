import { Module } from '@nestjs/common';
import { SlackController } from './slack.controller';
import { HttpModule } from '@nestjs/axios';
import { SlackService } from './slack.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SlackInstallation } from './slack.entity';
import { ConversationLog } from './entities/conversation-log.entity';
import { RagService } from './services/rag.service';

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([SlackInstallation, ConversationLog])],
  controllers: [SlackController],
  providers: [SlackService, RagService],
})
export class SlackModule { }
