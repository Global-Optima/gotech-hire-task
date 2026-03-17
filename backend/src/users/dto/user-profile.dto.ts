import { UserRole } from '../../entities/user.entity';

export class UserProfileDto {
  id: number;
  username: string;
  role: UserRole;
  createdAt: Date;
}
