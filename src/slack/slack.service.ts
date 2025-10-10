import { Injectable, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { SlackInstallation } from './slack.entity';
import axios from 'axios';

@Injectable()
export class SlackService {
    private logger = new Logger(SlackService.name);
    constructor(
        @InjectRepository(SlackInstallation)
        private repo: Repository<SlackInstallation>,
    ) { }

    async upsertInstallation(payload: any) {
        // payload is full oauth.v2.access response
        const teamId = payload.team?.id || payload.team_id;
        const teamName = payload.team?.name || payload.team_name || 'Unknown';
        const botToken = payload.access_token; // v2 returns access_token that is bot token usually
        const botUserId = payload.bot_user_id || payload.bot?.bot_user_id || null;
        const installedBy = payload.authed_user?.id || null;

        let inst = await this.repo.findOne({ where: { teamId } });
        if (!inst) {
            inst = this.repo.create({
                teamId,
                teamName,
                botUserId,
                botToken,
                installedByUserId: installedBy,
                raw: payload,
            });
        } else {
            inst.botToken = botToken;
            inst.botUserId = botUserId;
            inst.teamName = teamName;
            inst.raw = payload;
        }
        await this.repo.save(inst);
        return inst;
    }

    async findInstallationByTeamId(teamId: string) {
        return this.repo.findOne({ where: { teamId } });
    }

    async postMessage(botToken: string, channel: string, text: string) {
        const r = await axios.post('https://slack.com/api/chat.postMessage',
            { channel, text },
            { headers: { Authorization: `Bearer ${botToken}`, 'Content-Type': 'application/json' } }
        );
        if (!r.data.ok) {
            this.logger.warn('Slack postMessage failed: ' + JSON.stringify(r.data));
        }
        return r.data;
    }
}
