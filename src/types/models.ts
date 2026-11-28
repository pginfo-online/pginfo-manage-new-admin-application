import type { PlatformAdminStatus, PlatformPermission, PlatformRole } from './auth';

export type PropertyStatus = 'ACTIVE' | 'INACTIVE' | 'UNDER_MAINTENANCE' | 'ARCHIVED';
export type PropertyType = 'PG' | 'HOSTEL' | 'CO_LIVING' | 'FLAT' | 'APARTMENT' | 'RK' | 'OTHER';
export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'PARTIALLY_OCCUPIED' | 'UNDER_MAINTENANCE' | 'ARCHIVED';
export type BedStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'UNDER_MAINTENANCE' | 'ARCHIVED';

export type ResidentStatus =
  | 'PENDING_MOVE_IN'
  | 'ACTIVE'
  | 'NOTICE_PERIOD'
  | 'MOVED_OUT'
  | 'ARCHIVED';

export type BookingStatus =
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'CANCELLED'
  | 'EXPIRED';

export type ComplaintStatus =
  | 'RECEIVED'
  | 'VERIFIED'
  | 'NEED_MORE_TIME'
  | 'TEAM_WORKING'
  | 'PENDING'
  | 'RESOLVED';

export type ComplaintUrgency = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type AnnouncementStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'SENDING'
  | 'SENT'
  | 'FAILED';

export type PaymentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'REFUNDED'
  | 'DISPUTED';

export type PaymentMode =
  | 'CASH'
  | 'UPI'
  | 'BANK_TRANSFER'
  | 'CHEQUE'
  | 'RAZORPAY'
  | 'OTHER';

export type PayoutAccountStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'REJECTED';

export type KycStatus = 'PENDING' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED';

export type AdminCaseType =
  | 'KYC_REVIEW'
  | 'PAYMENT_DISPUTE'
  | 'FRAUD_SUSPICION'
  | 'COMPLIANCE'
  | 'TENANT_EVICTION'
  | 'PROPERTY_TAKEDOWN'
  | 'OTHER';

export type AdminCaseStatus =
  | 'OPEN'
  | 'IN_REVIEW'
  | 'BLOCKED'
  | 'RESOLVED'
  | 'REJECTED';

export type AdminCasePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface AdminUserListItem {
  id: string;
  email: string;
  mobile: string | null;
  firstName: string;
  lastName: string | null;
  emailVerified: boolean;
  mobileVerified: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  memberships: Array<{
    id: string;
    role: string;
    organization: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
  platformAdmin?: {
    id: string;
    role: PlatformRole;
    status: PlatformAdminStatus;
  } | null;
}

export interface AdminUserDetail extends AdminUserListItem {
  memberships: Array<{
    id: string;
    role: string;
    isActive: boolean;
    organization: {
      id: string;
      name: string;
      slug: string;
      isActive: boolean;
    };
  }>;
  recentAuditLogs?: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
}

export interface AdminPlatformAdminItem {
  id: string;
  userId: string;
  role: PlatformRole;
  status: PlatformAdminStatus;
  permissionOverrides: PlatformPermission[];
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string | null;
    mobile: string | null;
    isActive: boolean;
  };
  createdBy?: {
    id: string;
    email: string;
    firstName: string;
  } | null;
}

export interface AdminOrganizationItem {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    members: number;
    properties: number;
  };
}

export interface AdminPropertyItem {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  type: PropertyType;
  status: PropertyStatus;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  createdAt: string;
  organization: {
    id: string;
    name: string;
    slug: string;
  };
  _count: {
    rooms: number;
    residents: number;
  };
}

interface NamedEntity { id: string; name: string }
interface RoomLabel { id: string; roomNumber: string }
interface ResidentLabel { id: string; firstName: string; lastName: string | null }

export interface AdminRoomItem extends RoomLabel {
  floor: string | null;
  sharingType: string;
  rentAmount: number;
  status: RoomStatus;
  property: NamedEntity;
  _count: { beds: number };
}

export interface AdminBedItem {
  id: string;
  bedNumber: string;
  status: BedStatus;
  rentAmount: number | null;
  room: RoomLabel & { property: NamedEntity };
  residents: ResidentLabel[];
}

export interface AdminResidentItem extends ResidentLabel {
  status: ResidentStatus;
  joiningDate: string;
  moveInDate: string | null;
  moveOutDate: string | null;
  monthlyRent: number;
  securityDeposit: number;
  email: string | null;
  mobile: string;
  property: NamedEntity;
  room: RoomLabel | null;
  bed: { id: string; bedNumber: string } | null;
}

export interface AdminBookingItem {
  id: string;
  status: BookingStatus;
  expectedMoveIn: string | null;
  tokenAmount: number;
  createdAt: string;
  guestName: string;
  guestMobile: string;
  guestEmail: string | null;
  property: NamedEntity;
  bed: { id: string; bedNumber: string; room: RoomLabel } | null;
}

export interface AdminComplaintItem {
  id: string;
  description: string;
  location: string | null;
  category: NamedEntity;
  room: RoomLabel | null;
  assignedTo: string | null;
  urgency: ComplaintUrgency;
  status: ComplaintStatus;
  createdAt: string;
  property: NamedEntity;
}

export interface AdminAnnouncementItem {
  id: string;
  organizationId: string;
  title: string;
  body: string;
  scope: string;
  status: AnnouncementStatus;
  sentAt: string | null;
  createdAt: string;
  organization: NamedEntity;
}

export interface AdminPaymentItem {
  id: string;
  organizationId: string;
  amount: number;
  status: PaymentStatus;
  mode: PaymentMode;
  collectionDate: string;
  reference: string | null;
  createdAt: string;
  resident: (ResidentLabel & { mobile: string; property: NamedEntity }) | null;
}

export interface AdminLedgerItem {
  id: string;
  organizationId: string;
  invoiceNumber: string;
  amount: number;
  platformFee: number;
  transferAmount: number;
  collectionType?: string;
  razorpayTransferId?: string | null;
  status: string;
  createdAt: string;
  property: NamedEntity | null;
}

export interface AdminPendingWorkQueue {
  summary: { pendingPayments: number; pendingPaymentAmountPaise: number; pendingInvoices: number; pendingPayoutAccounts: number; truncated: boolean };
  payments: Array<Omit<AdminPaymentItem, 'resident' | 'collectionDate'> & { resident: ResidentLabel | null }>;
  invoices: Array<Omit<AdminLedgerItem, 'property'>>;
  payoutAccounts: Array<Pick<AdminPayoutAccountItem, 'id' | 'businessName' | 'accountNumberMasked' | 'status' | 'kycStatus'>>;
}

export interface AdminPayoutAccountItem {
  id: string;
  organizationId: string;
  businessName: string;
  accountNumberMasked: string;
  beneficiaryName: string;
  ifscCode: string;
  status: PayoutAccountStatus;
  kycStatus: KycStatus;
  createdAt: string;
  updatedAt: string;
  organization: {
    id: string;
    name: string;
  };
}

export interface AdminCaseItem {
  id: string;
  type: AdminCaseType;
  priority: AdminCasePriority;
  status: AdminCaseStatus;
  title: string;
  description?: string | null;
  organizationId?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  assignedToUserId?: string | null;
  evidence?: Record<string, unknown> | null;
  idempotencyKey?: string | null;
  resolution?: string | null;
  dueAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string | null;
  } | null;
  assignedTo?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string | null;
  } | null;
}

export interface PlatformSettingItem {
  id: string;
  key: string;
  value: unknown;
  description?: string | null;
  isPublic: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  updatedBy?: {
    id: string;
    email: string;
    firstName: string;
  } | null;
}

export interface AuditLogItem {
  id: string;
  userId: string | null;
  organizationId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface DashboardStatusGroup {
  status: string;
  _count: number;
}

export interface AdminDashboardData {
  period: {
    from: string;
    to: string;
  };
  users: {
    total: number;
    active: number;
    new: number;
  };
  organizations: {
    total: number;
    active: number;
  };
  properties: {
    total: number;
    byStatus: DashboardStatusGroup[];
  };
  inventory: {
    rooms: number;
    bedsByStatus: DashboardStatusGroup[];
  };
  residents: {
    byStatus: DashboardStatusGroup[];
  };
  finance: {
    collectedPaise: number;
    collections: number;
    pendingPaise: number;
    pendingPayments: number;
    disputedPayments: number;
    expensesPaise: number;
    expenses: number;
    grossRentPaise: number;
    platformFeesPaise: number;
    ownerTransfersPaise: number;
    invoices: number;
  };
  banks: {
    kycByStatus: DashboardStatusGroup[];
  };
  support: {
    complaintsByStatus: DashboardStatusGroup[];
    criticalOpenComplaints: number;
    casesByStatus: DashboardStatusGroup[];
    overdueCases: number;
  };
}

export interface PortfolioReportRow {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  properties: number;
  residents: number;
  collections: number;
  collectedPaise: number;
  expensesPaise: number;
  outstandingPaise: number;
}
