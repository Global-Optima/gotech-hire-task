import { AuthTokenPayload } from './auth-token-payload.interface';

export interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };
  user: AuthTokenPayload;
}
