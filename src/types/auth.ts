export const PLATFORM_ROLES = [
  'SUPER_ADMIN',
  'OPERATIONS_ADMIN',
  'FINANCE_ADMIN',
  'SUPPORT_ADMIN',
  'ANALYST',
  'AUDITOR',
] as const;

export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export const PLATFORM_ADMIN_STATUSES = [
  'ACTIVE',
  'SUSPENDED',
  'REVOKED',
] as const;

export type PlatformAdminStatus = (typeof PLATFORM_ADMIN_STATUSES)[number];

export const PLATFORM_PERMISSIONS = [
  'dashboard.read',
  'users.read',
  'users.write',
  'organizations.read',
  'organizations.write',
  'properties.read',
  'properties.write',
  'inventory.read',
  'inventory.write',
  'residents.read',
  'bookings.read',
  'finance.read',
  'finance.review',
  'banks.read',
  'banks.review',
  'reports.read',
  'audit.read',
  'support.read',
  'support.write',
  'settings.read',
  'settings.write',
  'admins.manage',
] as const;

export type PlatformPermission = (typeof PLATFORM_PERMISSIONS)[number];

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  mobile: string | null;
  activeOrganizationId?: string | null;
  activeOrganizationRole?: string | null;
}

export interface AuthResult {
  tokens: TokenPair;
  user: AuthUser;
}

export interface PlatformAdminContext {
  id: string;
  userId: string;
  role: PlatformRole;
  permissions: PlatformPermission[];
  email: string;
}

export interface AdminMeResponse {
  id: string;
  userId: string;
  role: PlatformRole;
  status: PlatformAdminStatus;
  permissions: PlatformPermission[];
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string | null;
    mobile: string | null;
    isActive: boolean;
  };
}

