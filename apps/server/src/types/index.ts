export interface TokenRequest {
  identity: string;
  room: string;
  ttlMinutes?: number;
}

export interface TokenResponse {
  token: string;
  identity: string;
  room: string;
  expiresAt: string;
}

export interface ErrorResponse {
  error: string;
  message: string;
  details?: unknown;
}
