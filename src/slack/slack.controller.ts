import { Controller, Get, Query, Post, Req, Res, Headers } from '@nestjs/common';
import { SlackService } from './slack.service';
import type { Response } from 'express';

@Controller('slack')
export class SlackController {
    constructor(private readonly slackService: SlackService) { }

    // Step 1: Redirect user to Slack for installation
    @Get('install')
    installApp(@Res() res: Response) {
        const url = this.slackService.generateOAuthUrl();
        return res.redirect(url);
    }

    // Step 2: Slack redirects here after OAuth authorization
    @Get('oauth/callback')
    async oauthCallback(@Query() query: any, @Res() res: Response) {
        const { code } = query;
        const result = await this.slackService.exchangeCodeForToken(code);
        return res.json(result);
    }

    // Step 3: Slack event subscription endpoint (for messages, mentions, etc.)
    @Post('events')
    async handleSlackEvent(@Req() req, @Headers('x-slack-signature') signature: string, @Headers('x-slack-request-timestamp') timestamp: string) {
        // Verify signature
        if (!this.slackService.verifySlackRequest(req.rawBody, signature, timestamp)) {
            return { status: 403, message: 'Invalid signature' };
        }

        const event = req.body;

        // Handle Slack URL verification
        if (event.type === 'url_verification') {
            return event.challenge;
        }

        // Handle normal Slack events
        await this.slackService.processEvent(event);
        return { ok: true };
    }
}
