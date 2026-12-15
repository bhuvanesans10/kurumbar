export type AuthRole = "SUPER_ADMIN" | "MODERATOR" | "MEMBER";

export interface AuthUserPayload {
  sub: string;
  role: AuthRole;
  email?: string;
  mobile?: string;
  name?: string;
  iat: number;
  exp: number;
}

export function isAdminRole(role: AuthRole | undefined): boolean {
  return role === "SUPER_ADMIN" || role === "MODERATOR";
}
