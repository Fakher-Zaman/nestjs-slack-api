export class SlackEventDto {
    token?: string;
    challenge?: string;
    type: string;
    team_id?: string;
    api_app_id?: string;
    event?: SlackMessageEventDto;
    event_id?: string;
    event_time?: number;
}

export class SlackMessageEventDto {
    type: string;
    user: string;
    text: string;
    ts: string;
    channel: string;
    event_ts: string;
    channel_type?: string;
    team?: string;
    thread_ts?: string;
    bot_id?: string;
}
