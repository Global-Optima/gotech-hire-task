import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index, Exclude } from 'typeorm';
import { USER_ROLE } from '../common/constants';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  @Index()
  username: string;

  @Column()
  @Exclude()
  password: string;

  @Column({ default: USER_ROLE.USER })
  role: string;

  @CreateDateColumn()
  createdAt: Date;
}
