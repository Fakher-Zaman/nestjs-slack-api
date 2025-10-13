import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { createHmac, timingSafeEqual } from 'crypto';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class SlackService {
    private readonly logger = new Logger(SlackService.name);

    constructor(private readonly config: ConfigService, private readonly http: HttpService) { }

    generateOAuthUrl(): string {
        const clientId = this.config.get('SLACK_CLIENT_ID');
        const redirectUri = this.config.get('SLACK_REDIRECT_URI');
        const scopes = encodeURIComponent('chat:write,channels:history,app_mentions:read,users:read');
        return `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${redirectUri}`;
    }

    async exchangeCodeForToken(code: string) {
        const clientId = this.config.get('SLACK_CLIENT_ID');
        const clientSecret = this.config.get('SLACK_CLIENT_SECRET');
        const redirectUri = this.config.get('SLACK_REDIRECT_URI');

        const tokenResponse = await firstValueFrom(
            this.http.post('https://slack.com/api/oauth.v2.access', null, {
                params: {
                    client_id: clientId,
                    client_secret: clientSecret,
                    code,
                    redirect_uri: redirectUri,
                },
            })
        );

        const data = tokenResponse.data;

        if (!data.ok) {
            this.logger.error('Slack OAuth failed', data);
            throw new Error('Slack OAuth failed');
        }

        // Store tenant info in your DB
        const tenantData = {
            team_id: data.team.id,
            team_name: data.team.name,
            access_token: data.access_token,
            bot_user_id: data.bot_user_id,
        };

        // TODO: Save tenantData to your database
        this.logger.log(`Tenant connected: ${data.team.name}`);

        return tenantData;
    }

    verifySlackRequest(rawBody: string, signature: string, timestamp: string): boolean {
        const signingSecret = this.config.get('SLACK_SIGNING_SECRET');
        const time = Math.floor(Date.now() / 1000);
        if (Math.abs(time - Number(timestamp)) > 300) return false; // prevent replay attacks

        const sigBase = `v0:${timestamp}:${rawBody}`;
        const mySignature = `v0=${createHmac('sha256', signingSecret).update(sigBase).digest('hex')}`;

        try {
            return timingSafeEqual(Buffer.from(mySignature), Buffer.from(signature));
        } catch {
            return false;
        }
    }

    async processEvent(event: any) {
        this.logger.log(`Received Slack event: ${JSON.stringify(event)}`);

        if (event.event?.type === 'app_mention') {
            const user = event.event.user;
            const channel = event.event.channel;

            // Here you can later integrate tenant-based AI or other responses
            this.logger.log(`User ${user} mentioned the app in channel ${channel}`);
        }
    }
}
