import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('conversation_logs')
export class ConversationLog {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    team_id: string;

    @Column()
    channel_id: string;

    @Column()
    user_id: string;

    @Column({ nullable: true })
    user_name: string;

    @Column({ nullable: true })
    user_email: string;

    @Column('text')
    user_message: string;

    @Column('text')
    bot_response: string;

    @Column({ nullable: true })
    thread_ts: string;

    @Column({ nullable: true })
    message_ts: string;

    @Column('jsonb', { nullable: true })
    metadata: any;

    @CreateDateColumn()
    created_at: Date;
}
