import { Module } from '@nestjs/common';
import { SlackController } from './slack.controller';
import { HttpModule } from '@nestjs/axios';
import { SlackService } from './slack.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SlackInstallation } from './slack.entity';

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([SlackInstallation])],
  controllers: [SlackController],
  providers: [SlackService],
})
export class SlackModule { }
