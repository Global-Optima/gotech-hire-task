export interface AuthResponseDto {
  token: string;
  userId: number;
}

export interface TokenPayload {
  userId: number;
  username: string;
}
