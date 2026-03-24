import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

// Room описывает отдельную чат-комнату.
@Entity('rooms')
export class Room {
  // Уникальный id комнаты.
  @PrimaryGeneratedColumn()
  id: number;

  // Название комнаты уникально, чтобы не создавать дубликаты с одинаковым именем.
  @Column({ unique: true })
  name: string;

  // Описание комнаты показывается в sidebar и может быть пустым.
  @Column({ nullable: true })
  description: string;

  // Дата создания полезна для сортировки/аудита.
  @CreateDateColumn()
  createdAt: Date;
}
