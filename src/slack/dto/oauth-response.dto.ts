export class OAuthResponseDto {
    ok: boolean;
    access_token?: string;
    token_type?: string;
    scope?: string;
    bot_user_id?: string;
    app_id?: string;
    team?: TeamInfoDto;
    error?: string;
}

export class TeamInfoDto {
    id: string;
    name: string;
}
