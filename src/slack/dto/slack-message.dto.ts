export class SendMessageDto {
    channel: string;
    text: string;
    thread_ts?: string;
    blocks?: any[];
}

export class SlackMessageResponseDto {
    ok: boolean;
    channel?: string;
    ts?: string;
    message?: any;
    error?: string;
}
