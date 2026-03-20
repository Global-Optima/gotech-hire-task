import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

// User хранит учетные записи приложения.
@Entity('users')
export class User {
  // Первичный ключ пользователя.
  @PrimaryGeneratedColumn()
  id: number;

  // Username уникален и используется при логине.
  @Column({ unique: true })
  username: string;

  // Password содержит уже захешированное значение.
  @Column()
  password: string;

  // Время создания записи о пользователе.
  @CreateDateColumn()
  createdAt: Date;
}
