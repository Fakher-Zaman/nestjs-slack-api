export class UserInfoDto {
    id: string;
    name: string;
    real_name?: string;
    profile?: UserProfileDto;
}

export class UserProfileDto {
    email?: string;
    display_name?: string;
    real_name?: string;
    image_24?: string;
    image_32?: string;
    image_48?: string;
}
