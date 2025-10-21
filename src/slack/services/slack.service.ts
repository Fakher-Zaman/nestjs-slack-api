import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHmac, timingSafeEqual } from 'crypto';
import { firstValueFrom } from 'rxjs';
import { SlackInstallation, ConversationLog } from '../entities';
import { RagService } from './rag.service';
import {
    OAuthResponseDto,
    UserInfoDto,
    SlackMessageResponseDto,
    SendMessageDto,
    RagContextDto,
    SlackEventDto,
    SlackMessageEventDto,
    SlackAppUninstalledEventDto
} from '../dto';

@Injectable()
export class SlackService {
    private readonly logger = new Logger(SlackService.name);

    constructor(
        private readonly config: ConfigService,
        private readonly http: HttpService,
        private readonly ragService: RagService,
        @InjectRepository(SlackInstallation)
        private readonly installationRepo: Repository<SlackInstallation>,
        @InjectRepository(ConversationLog)
        private readonly conversationRepo: Repository<ConversationLog>,
    ) { }

    generateOAuthUrl(): string {
        const clientId = this.config.get('SLACK_CLIENT_ID');
        const redirectUri = this.config.get('SLACK_REDIRECT_URI');
        const scopes = encodeURIComponent('chat:write,channels:history,groups:history,im:history,mpim:history,app_mentions:read,users:read,users:read.email');
        return `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${redirectUri}`;
    }

    async exchangeCodeForToken(code: string): Promise<SlackInstallation> {
        const clientId = this.config.get('SLACK_CLIENT_ID');
        const clientSecret = this.config.get('SLACK_CLIENT_SECRET');
        const redirectUri = this.config.get('SLACK_REDIRECT_URI');

        const response = await firstValueFrom(
            this.http.post<OAuthResponseDto>('https://slack.com/api/oauth.v2.access', null, {
                params: { client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri },
            }),
        );

        const data = response.data;
        if (!data.ok || !data.team || !data.access_token) {
            throw new Error(`Slack OAuth failed: ${data.error || 'Missing required data'}`);
        }

        console.log(`Slack oauth token response is: ${JSON.stringify(data)}`);

        // Save or update tenant info in DB
        let installation = await this.installationRepo.findOne({ where: { team_id: data.team.id } });
        if (installation) {
            installation.access_token = data.access_token;
            installation.team_name = data.team.name;
            if (data.bot_user_id) {
                installation.bot_user_id = data.bot_user_id;
            }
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

        this.logger.log(`Tenant saved: ${data.team.name} (${data.team.id})`);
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

    async processEvent(event: SlackEventDto): Promise<void> {
        this.logger.log(`Slack Event: ${JSON.stringify(event)}`);

        // Handle message events
        if (event.event?.type === 'message' && !event.event.bot_id) {
            await this.handleMessage(event.event);
        }

        // Handle app mentions
        if (event.event?.type === 'app_mention') {
            await this.handleAppMention(event.event);
        }
    }

    private async handleMessage(messageEvent: SlackMessageEventDto): Promise<void> {
        const { text, user, channel, ts, thread_ts, team } = messageEvent;

        if (!team) {
            this.logger.warn(`No team ID in message event`);
            return;
        }

        this.logger.log(`Message from user ${user}: ${text}`);

        // Get tenant configuration
        const installation = await this.installationRepo.findOne({ where: { team_id: team } });
        if (!installation || !installation.is_active) {
            this.logger.warn(`No active installation for team ${team}`);
            return;
        }

        // Check if tenant is linked
        if (!installation.tenant_id) {
            await this.sendLinkAccountMessage(installation.access_token, channel, installation.id);
            return;
        }

        // Extract user context
        const userInfo = await this.getUserInfo(installation.access_token, user);

        // Call RAG API with full context
        const ragContext: RagContextDto = {
            teamId: team,
            userId: user,
            userName: userInfo?.real_name || userInfo?.name,
            userEmail: userInfo?.profile?.email,
            channelId: channel,
            message: text,
        };

        const ragResponse = await this.ragService.getResponse(ragContext);

        // Send response to Slack
        const responseTs = await this.sendMessage(
            installation.access_token,
            channel,
            ragResponse,
            thread_ts || ts
        );

        // Log conversation to database
        await this.logConversation({
            team_id: team,
            channel_id: channel,
            user_id: user,
            user_name: userInfo?.real_name || userInfo?.name,
            user_email: userInfo?.profile?.email,
            user_message: text,
            bot_response: ragResponse,
            thread_ts: thread_ts || ts,
            message_ts: responseTs || undefined,
            metadata: { event: messageEvent },
        });

        this.logger.log(`Response sent and logged`);
    }

    private async handleAppMention(mentionEvent: SlackMessageEventDto): Promise<void> {
        const { text, user, channel, ts, thread_ts, team } = mentionEvent;

        if (!team) {
            this.logger.warn(`No team ID in mention event`);
            return;
        }

        this.logger.log(`App mentioned by user ${user}: ${text}`);

        // Get tenant configuration
        const installation = await this.installationRepo.findOne({ where: { team_id: team } });
        if (!installation || !installation.is_active) {
            this.logger.warn(`No active installation for team ${team}`);
            return;
        }

        // Check if tenant is linked
        if (!installation.tenant_id) {
            await this.sendLinkAccountMessage(installation.access_token, channel, installation.id);
            return;
        }

        // Extract user context
        const userInfo = await this.getUserInfo(installation.access_token, user);

        // Remove bot mention from text
        const cleanText = text.replace(/<@[A-Z0-9]+>/g, '').trim();

        // Call RAG API with full context
        const ragContext: RagContextDto = {
            teamId: team,
            userId: user,
            userName: userInfo?.real_name || userInfo?.name,
            userEmail: userInfo?.profile?.email,
            channelId: channel,
            message: cleanText,
        };

        const ragResponse = await this.ragService.getResponse(ragContext);

        // Send response to Slack
        const responseTs = await this.sendMessage(
            installation.access_token,
            channel,
            ragResponse,
            thread_ts || ts
        );

        // Log conversation to database
        await this.logConversation({
            team_id: team,
            channel_id: channel,
            user_id: user,
            user_name: userInfo?.real_name || userInfo?.name,
            user_email: userInfo?.profile?.email,
            user_message: cleanText,
            bot_response: ragResponse,
            thread_ts: thread_ts || ts,
            message_ts: responseTs || undefined,
            metadata: { event: mentionEvent },
        });

        this.logger.log(`Response sent and logged`);
    }

    async updateTenantId(installationId: string, tenantId: string): Promise<SlackInstallation> {
        const installation = await this.installationRepo.findOne({ where: { id: installationId } });
        if (!installation) {
            throw new Error(`Slack installation not found with id: ${installationId}`);
        }

        installation.tenant_id = tenantId;
        await this.installationRepo.save(installation);
        
        this.logger.log(`Tenant ID updated for installation ${installationId}: ${tenantId}`);
        return installation;
    }

    /**
     * Handle app uninstalled event - delete the installation record from database
     * @param teamId - The Slack team ID that uninstalled the app
     */
    async handleAppUninstalled(teamId: string): Promise<void> {
        this.logger.log(`App uninstalled event received for team: ${teamId}`);
        
        try {
            // Find the installation record by team_id
            const installation = await this.installationRepo.findOne({ 
                where: { team_id: teamId } 
            });
            
            if (!installation) {
                this.logger.warn(`No installation found for team ${teamId} during uninstall`);
                return;
            }
            
            this.logger.log(`Deleting installation record for team: ${installation.team_name} (${teamId})`);
            
            // Delete the installation record from the database
            await this.installationRepo.remove(installation);
            
            this.logger.log(`Successfully deleted installation record for team ${teamId}`);
            
        } catch (error) {
            this.logger.error(`Failed to handle app uninstall for team ${teamId}: ${error.message}`);
            throw error;
        }
    }

    private async getUserInfo(accessToken: string, userId: string): Promise<UserInfoDto | null> {
        try {
            const response = await firstValueFrom(
                this.http.get<{ ok: boolean; user: UserInfoDto }>('https://slack.com/api/users.info', {
                    params: { user: userId },
                    headers: { Authorization: `Bearer ${accessToken}` },
                })
            );

            if (response.data.ok) {
                return response.data.user;
            }
        } catch (error) {
            this.logger.error(`Failed to get user info: ${error.message}`);
        }
        return null;
    }

    private async sendMessage(
        accessToken: string,
        channel: string,
        text: string,
        threadTs?: string
    ): Promise<string | null> {
        try {
            const messageDto: SendMessageDto = {
                channel,
                text,
                thread_ts: threadTs,
            };

            const response = await firstValueFrom(
                this.http.post<SlackMessageResponseDto>(
                    'https://slack.com/api/chat.postMessage',
                    messageDto,
                    {
                        headers: { Authorization: `Bearer ${accessToken}` },
                    }
                )
            );

            if (response.data.ok && response.data.ts) {
                return response.data.ts;
            } else {
                this.logger.error(`Failed to send message: ${response.data.error}`);
            }
        } catch (error) {
            this.logger.error(`Error sending message: ${error.message}`);
        }
        return null;
    }

    private async sendLinkAccountMessage(accessToken: string, channel: string, installationId: string): Promise<void> {
        try {
            const blocks = [
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": ":wave: *Hi there!* I'm Nexo, your AI assistant."
                    }
                },
                {
                    "type": "section",
                    "text": {
                        "type": "mrkdwn",
                        "text": "To get started and answer your questions, I need to connect this Slack workspace to your Docomi account. This is a one-time setup that enables me to provide personalized responses."
                    }
                },
                {
                    "type": "actions",
                    "elements": [
                        {
                            "type": "button",
                            "text": {
                                "type": "plain_text",
                                "text": "🔗 Connect Account",
                                "emoji": true
                            },
                            "style": "primary",
                            "url": `http://localhost:8080/auth?slack_id=${installationId}`
                        }
                    ]
                }
            ];

            await this.http.post('https://slack.com/api/chat.postMessage', {
                channel,
                blocks,
                text: '🔗 Connect your Docomi account to start using Nexo Bot'
            }, {
                headers: { Authorization: `Bearer ${accessToken}` }
            }).toPromise();

            this.logger.log('Link account message sent');
        } catch (error) {
            this.logger.error(`Error sending link account message: ${error.message}`);
        }
    }

    private async logConversation(data: Partial<ConversationLog>): Promise<void> {
        try {
            const log = this.conversationRepo.create(data);
            await this.conversationRepo.save(log);
            this.logger.log(`Conversation logged: ${log.id}`);
        } catch (error) {
            this.logger.error(`Failed to log conversation: ${error.message}`);
        }
    }
}
