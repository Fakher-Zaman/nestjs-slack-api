import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHmac, timingSafeEqual } from 'crypto';
import { firstValueFrom } from 'rxjs';
import { SlackInstallation } from './slack.entity';

@Injectable()
export class SlackService {
    private readonly logger = new Logger(SlackService.name);

    constructor(
        private readonly config: ConfigService,
        private readonly http: HttpService,
        @InjectRepository(SlackInstallation)
        private readonly installationRepo: Repository<SlackInstallation>,
    ) { }

    generateOAuthUrl(): string {
        const clientId = this.config.get('SLACK_CLIENT_ID');
        const redirectUri = this.config.get('SLACK_REDIRECT_URI');
        const scopes = encodeURIComponent('chat:write,app_mentions:read,users:read');
        return `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${redirectUri}`;
    }

    async exchangeCodeForToken(code: string) {
        const clientId = this.config.get('SLACK_CLIENT_ID');
        const clientSecret = this.config.get('SLACK_CLIENT_SECRET');
        const redirectUri = this.config.get('SLACK_REDIRECT_URI');

        const response = await firstValueFrom(
            this.http.post('https://slack.com/api/oauth.v2.access', null, {
                params: { client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri },
            }),
        );

        const data = response.data;
        if (!data.ok) throw new Error(`Slack OAuth failed: ${JSON.stringify(data)}`);

        // Save or update tenant info in DB
        let installation = await this.installationRepo.findOne({ where: { team_id: data.team.id } });
        if (installation) {
            installation.access_token = data.access_token;
            installation.team_name = data.team.name;
            installation.bot_user_id = data.bot_user_id;
            installation.is_active = true;
        } else {
            installation = this.installationRepo.create({
                team_id: data.team.id,
                team_name: data.team.name,
                access_token: data.access_token,
                bot_user_id: data.bot_user_id,
                is_active: true,
            });
        }

        await this.installationRepo.save(installation);

        this.logger.log(`✅ Tenant saved: ${data.team.name} (${data.team.id})`);
        return installation;
    }

    verifySlackRequest(rawBody: string, signature: string, timestamp: string): boolean {
        const signingSecret = this.config.get('SLACK_SIGNING_SECRET');
        const sigBase = `v0:${timestamp}:${rawBody}`;
        const mySig = `v0=${createHmac('sha256', signingSecret).update(sigBase).digest('hex')}`;
        try {
            return timingSafeEqual(Buffer.from(mySig), Buffer.from(signature));
        } catch {
            return false;
        }
    }

    async processEvent(event: any) {
        this.logger.log(`📨 Slack Event: ${JSON.stringify(event)}`);
    }
}
