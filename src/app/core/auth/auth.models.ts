export interface LoginRequestDto {
  username: string;
  password: string;
}

export interface AuthTokenResponseDto {
  accessToken: string | null;
  expiresAtUtc: string;
  tokenType: string | null;
}

export interface AuthSessionDto {
  accessToken: string;
  expiresAtUtc: string;
  tokenType: string;
  username: string;
}
