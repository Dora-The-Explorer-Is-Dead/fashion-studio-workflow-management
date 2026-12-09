export const USER_ROLES = [
  "admin",
  "manager",
  "sales",
  "production",
  "inventory",
  "accounts",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface AuthenticatedUser {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
}