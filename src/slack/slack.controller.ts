import { Controller, Get, Query, Post, Req, Res, Headers, Body, HttpCode, HttpStatus, Param } from '@nestjs/common';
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
        
        // Redirect to SmartDoc Admin auth page with slack record id
        const redirectUrl = `http://localhost:8080/auth?slack_id=${result.id}`;
        return res.redirect(redirectUrl);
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

    // Update tenant_id for a Slack installation
    @Post('update-tenant/:id')
    async updateTenantId(
        @Param('id') id: string,
        @Body() body: { tenantId: string },
        @Res() res: Response
    ) {
        try {
            const result = await this.slackService.updateTenantId(id, body.tenantId);
            return res.json({ success: true, data: result });
        } catch (error) {
            return res.status(500).json({ success: false, error: error.message });
        }
    }
}
