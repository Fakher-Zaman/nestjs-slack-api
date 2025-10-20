import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('slack_installations')
export class SlackInstallation {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    team_id: string;

    @Column()
    team_name: string;

    @Column()
    access_token: string;

    @Column({ nullable: true })
    bot_user_id: string;

@Column({ default: false })
    is_active: boolean;

    @Column({ nullable: true })
    tenant_id: string;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;
}
