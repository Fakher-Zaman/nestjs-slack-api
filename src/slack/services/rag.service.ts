import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

export interface RagContext {
    teamId: string;
    userId: string;
    userName?: string;
    userEmail?: string;
    channelId: string;
    message: string;
}

@Injectable()
export class RagService {
    private readonly logger = new Logger(RagService.name);

    constructor(
        private readonly http: HttpService,
        private readonly config: ConfigService,
    ) { }

    async getResponse(context: RagContext): Promise<string> {
        const ragApiUrl = this.config.get('RAG_API_URL');

        // If RAG API URL is configured, call it
        if (ragApiUrl) {
            try {
                this.logger.log(`🤖 Calling RAG API: ${ragApiUrl}`);
                const response = await firstValueFrom(
                    this.http.post(ragApiUrl, context, { timeout: 10000 })
                );
                return response.data.message || response.data.response || 'No response from RAG API';
            } catch (error) {
                this.logger.error(`RAG API error: ${error.message}`);
                return this.getMockResponse(context);
            }
        }

        // Otherwise, return mock response
        return this.getMockResponse(context);
    }

    private getMockResponse(context: RagContext): string {
        const responses = [
            `Hi ${context.userName || 'there'}! I received your message: "${context.message}". This is a mock RAG response. I'm here to help!`,
            `Thanks for reaching out! Your query about "${context.message}" has been noted. This is a simulated response from the RAG system.`,
            `Hello! I understand you're asking about "${context.message}". In the future, I'll connect to a real RAG API to provide more intelligent responses.`,
            `Got it! Your message "${context.message}" is being processed. This is a placeholder response until the RAG API is integrated.`,
        ];

        const randomIndex = Math.floor(Math.random() * responses.length);
        return responses[randomIndex];
    }
}
