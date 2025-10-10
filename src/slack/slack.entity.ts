import { Entity, Column, PrimaryGeneratedColumn, Index } from 'typeorm';

@Entity('slack_installations')
export class SlackInstallation {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Index({ unique: true })
    @Column()
    teamId: string;

    @Column()
    teamName: string;

    @Column()
    botUserId: string;

    @Column()
    botToken: string;

    @Column({ nullable: true })
    installedByUserId: string;

    @Column({ type: 'json', nullable: true })
    raw: any;

    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    createdAt: Date;
}
