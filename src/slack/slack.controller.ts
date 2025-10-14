import { Controller, Get, Query, Post, Req, Res, Headers, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { SlackService } from './services/slack.service';
import { OAuthCallbackDto, SlackEventDto } from './dto';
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
    async oauthCallback(@Query() query: OAuthCallbackDto, @Res() res: Response) {
        const result = await this.slackService.exchangeCodeForToken(query.code);
        return res.json(result);
    }

    // Step 3: Slack event subscription endpoint (for messages, mentions, etc.)
    @Post('events')
    @HttpCode(HttpStatus.OK)
    async handleSlackEvent(
        @Req() req,
        @Body() event: SlackEventDto,
        @Headers('x-slack-signature') signature: string,
        @Headers('x-slack-request-timestamp') timestamp: string
    ) {
        // Verify signature
        if (!this.slackService.verifySlackRequest(req.rawBody, signature, timestamp)) {
            return { status: 403, message: 'Invalid signature' };
        }

        // Handle Slack URL verification
        if (event.type === 'url_verification') {
            return event.challenge;
        }

        // Handle normal Slack events
        await this.slackService.processEvent(event);
        return { ok: true };
    }
}
