import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class AiService {
    private logger = new Logger(AiService.name);
    private apiUrl = process.env.AI_API_URL;
    private apiKey = process.env.AI_API_KEY;

    async ask(tenantId: string | null, message: string) {
        if (!this.apiUrl) {
            this.logger.error('AI_API_URL is not configured');
            return "Sorry — AI service is not configured.";
        }

        // Example HTTP POST to your AI service. Adapt to your API contract.
        const payload = {
            tenantId,
            message,
        };
        try {
            const resp = await axios.post(this.apiUrl, payload, {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: this.apiKey ? `Bearer ${this.apiKey}` : undefined,
                }
            });
            // expect { answer: "..." } or adapt
            if (resp.data?.answer) return resp.data.answer;
            if (typeof resp.data === 'string') return resp.data;
            return JSON.stringify(resp.data).slice(0, 3000);
        } catch (err) {
            this.logger.error('AI request failed', err?.message || err.toString());
            return "Sorry — I couldn't get an answer right now.";
        }
    }
}
