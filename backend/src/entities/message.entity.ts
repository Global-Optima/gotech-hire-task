import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

// Message хранит сообщения чата в БД.
@Entity('messages')
export class Message {
  // Уникальный идентификатор сообщения.
  @PrimaryGeneratedColumn()
  id: number;

  // room_id индексирован, потому что история почти всегда фильтруется по комнате.
  @Index()
  @Column()
  room_id: number;

  // user_id индексирован для быстрых owner-check операций и фильтраций.
  @Index()
  @Column()
  user_id: number;

  // Текст сообщения хранится как text, чтобы не упираться в короткий varchar.
  @Column('text')
  content: string;

  // senderName сохраняет display name пользователя на момент отправки.
  @Column({ nullable: true })
  senderName: string;

  // Время создания автоматически проставляется TypeORM.
  @CreateDateColumn()
  createdAt: Date;
}
