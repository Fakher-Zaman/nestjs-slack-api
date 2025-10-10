import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class SlackSignatureGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const req = context.switchToHttp().getRequest();
        const signingSecret = process.env.SLACK_SIGNING_SECRET;
        if (!signingSecret) {
            throw new UnauthorizedException('Slack signing secret not configured');
        }

        const timestamp = req.headers['x-slack-request-timestamp'];
        const slackSig = req.headers['x-slack-signature'];
        const rawBody = req.rawBody; // set up in main.ts to capture raw body

        if (!timestamp || !slackSig || !rawBody) {
            throw new UnauthorizedException('Missing Slack signature headers or body');
        }

        // optionally protect against replay attacks (5 min)
        const fiveMinutes = 60 * 5;
        const ts = parseInt(timestamp, 10);
        if (Math.abs(Date.now() / 1000 - ts) > fiveMinutes) {
            throw new UnauthorizedException('Request timestamp out of range');
        }

        const basestring = `v0:${timestamp}:${rawBody}`;
        const hmac = 'v0=' + crypto.createHmac('sha256', signingSecret).update(basestring).digest('hex');

        if (!crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(slackSig))) {
            throw new UnauthorizedException('Invalid Slack signature');
        }

        return true;
    }
}
