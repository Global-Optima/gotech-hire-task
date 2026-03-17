import { AuthenticatedUser } from '../types/authenticated-user.interface';

export interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };
  user: AuthenticatedUser;
}
