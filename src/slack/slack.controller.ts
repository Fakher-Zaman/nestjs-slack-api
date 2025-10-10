import {
    Controller, Get, Post, Body, Query, Req, Res, Logger, UseGuards, HttpCode,
} from '@nestjs/common';
import { SlackService } from './slack.service';
import { SlackEventDto } from './dto/slack-event.dto';
import { SlackSignatureGuard } from '../common/slack-signature.guard';
import axios from 'axios';
import { AiService } from '../ai/ai.service';
import type { Response, Request } from 'express';

@Controller('api/slack')
export class SlackController {
    private logger = new Logger(SlackController.name);

    constructor(
        private slackService: SlackService,
        private aiService: AiService,
    ) { }

    // OAuth callback
    @Get('oauth/callback')
    async oauthCallback(@Query() query: any, @Res() res: Response) {
        const code = query.code;
        if (!code) {
            return res.status(400).send('Missing code');
        }

        const clientId = process.env.SLACK_CLIENT_ID;
        const clientSecret = process.env.SLACK_CLIENT_SECRET;
        
        if (!clientId || !clientSecret) {
            this.logger.error('Missing Slack OAuth credentials');
            return res.status(500).send('OAuth not configured');
        }

        const params = new URLSearchParams();
        params.append('code', code);
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);
        if (process.env.SLACK_OAUTH_REDIRECT_URI) {
            params.append('redirect_uri', process.env.SLACK_OAUTH_REDIRECT_URI);
        }

        try {
            const r = await axios.post('https://slack.com/api/oauth.v2.access', params.toString(), {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            });
            if (!r.data.ok) {
                this.logger.warn('OAuth exchange failed: ' + JSON.stringify(r.data));
                return res.status(500).send('OAuth exchange failed: ' + JSON.stringify(r.data));
            }
            const inst = await this.slackService.upsertInstallation(r.data);
            // You might want to redirect to a "Success" page in your SaaS dashboard with tenant context
            return res.redirect(`${process.env.SLACK_OAUTH_REDIRECT_SUCCESS_URL || '/'}`);
        } catch (err) {
            this.logger.error('OAuth exception', err);
            return res.status(500).send('OAuth error');
        }
    }

    // Slack Events API
    @Post('events')
    @UseGuards(SlackSignatureGuard)
    @HttpCode(200)
    async events(@Req() req: Request, @Body() body: SlackEventDto) {
        // URL verification
        if (body.type === 'url_verification' && (body as any).challenge) {
            return { challenge: (body as any).challenge };
        }

        const event = body.event;
        if (!event) return { ok: true };

        // handle app_mention
        if (event.type === 'app_mention' || event.channel_type === 'im') {
            const teamId = (req.body as any).team_id || (req.body as any).team?.id || req.headers['x-slack-team-id'];
            if (!teamId) {
                this.logger.warn('Missing teamId on event');
                return { ok: true };
            }

            const inst = await this.slackService.findInstallationByTeamId(teamId);
            if (!inst?.botToken) {
                this.logger.warn('No bot token found for team');
                return { ok: true };
            }

            const text = event.text || event.blocks?.map(b => b.text).join(' ') || '';
            const channel = event.channel;

            // Ask AI
            const aiAnswer = await this.aiService.ask(inst?.id || null, text);

            // respond via chat.postMessage (async, fire-and-forget)
            this.slackService.postMessage(inst.botToken, channel, aiAnswer).catch(err => {
                this.logger.error('Failed to send message to Slack: ' + err?.message);
            });
        }

        // Add other event handlers as needed

        return { ok: true };
    }

    // Slash commands endpoint (e.g., /ask)
    @Post('commands')
    @UseGuards(SlackSignatureGuard)
    @HttpCode(200)
    async commands(@Req() req: Request, @Res() res: Response) {
        // Slack sends application/x-www-form-urlencoded form body for commands
        const body = req.body; // ensure body parser is configured to parse urlencoded
        const text = body.text;
        const teamId = body.team_id;
        const channelId = body.channel_id;
        const userId = body.user_id;

        const inst = await this.slackService.findInstallationByTeamId(teamId);
        
        if (!inst?.botToken) {
            this.logger.warn('No bot token found for team');
            return res.json({ response_type: 'ephemeral', text: 'Bot not configured for this workspace.' });
        }

        // Immediately acknowledge so Slack doesn't time out
        res.json({ response_type: 'ephemeral', text: 'Let me think... :robot_face:' });

        // Process in background (but we can't background outside request in this simple example)
        const answer = await this.aiService.ask(inst?.id || null, text);
        // Post the answer publicly to the channel or ephemeral to user:
        await this.slackService.postMessage(inst.botToken, channelId, `<@${userId}> ${answer}`);
    }
}
