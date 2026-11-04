import type { PlatformAdminStatus, PlatformPermission, PlatformRole } from './auth';

export type PropertyStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'MAINTENANCE'
  | 'ARCHIVED';

export type PropertyType =
  | 'INDEPENDENT_BUILDING'
  | 'APARTMENT'
  | 'VILLA'
  | 'HOSTEL';

export type RoomStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'PARTIALLY_OCCUPIED'
  | 'MAINTENANCE'
  | 'BLOCKED'
  | 'INACTIVE';

export type BedStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'RESERVED'
  | 'MAINTENANCE'
  | 'BLOCKED';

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
    beds: number;
  };
}

export interface AdminRoomItem {
  id: string;
  organizationId: string;
  propertyId: string;
  roomNumber: string;
  floor: number;
  sharingType: string;
  baseRentPaise: number;
  status: RoomStatus;
  property: {
    id: string;
    name: string;
    slug: string;
  };
  _count: {
    beds: number;
  };
}

export interface AdminBedItem {
  id: string;
  organizationId: string;
  propertyId: string;
  roomId: string;
  bedNumber: string;
  status: BedStatus;
  monthlyRentPaise: number;
  depositPaise: number;
  room: {
    id: string;
    roomNumber: string;
    property: {
      id: string;
      name: string;
    };
  };
  occupancyRecords?: Array<{
    resident: {
      id: string;
      user: {
        id: string;
        firstName: string;
        lastName: string | null;
        email: string;
        mobile: string | null;
      };
    };
  }>;
}

export interface AdminResidentItem {
  id: string;
  organizationId: string;
  propertyId: string;
  roomId: string;
  bedId: string;
  status: ResidentStatus;
  moveInDate: string;
  moveOutDate: string | null;
  rentPaise: number;
  depositPaise: number;
  user: {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string;
    mobile: string | null;
  };
  property: {
    id: string;
    name: string;
  };
  room: {
    id: string;
    roomNumber: string;
  };
  bed: {
    id: string;
    bedNumber: string;
  };
}

export interface AdminBookingItem {
  id: string;
  organizationId: string;
  propertyId: string;
  roomId: string;
  bedId: string;
  status: BookingStatus;
  expectedCheckInDate: string;
  tokenAmountPaise: number;
  createdAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string | null;
    email: string;
    mobile: string | null;
  };
  property: {
    id: string;
    name: string;
  };
  room: {
    id: string;
    roomNumber: string;
  };
  bed: {
    id: string;
    bedNumber: string;
  };
}

export interface AdminComplaintItem {
  id: string;
  organizationId: string;
  propertyId: string;
  ticketNumber: string;
  title: string;
  description: string;
  urgency: ComplaintUrgency;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
  property: {
    id: string;
    name: string;
  };
  resident?: {
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string | null;
      email: string;
    };
  } | null;
  assignedTo?: {
    id: string;
    firstName: string;
    lastName: string | null;
  } | null;
}

export interface AdminAnnouncementItem {
  id: string;
  organizationId: string;
  title: string;
  message: string;
  scope: string;
  status: AnnouncementStatus;
  sentAt: string | null;
  createdAt: string;
  organization: {
    id: string;
    name: string;
  };
}

export interface AdminPaymentItem {
  id: string;
  organizationId: string;
  propertyId: string;
  amount: number; // in paise!
  status: PaymentStatus;
  paymentMode: PaymentMode;
  collectionDate: string;
  referenceNumber: string | null;
  createdAt: string;
  organization: {
    id: string;
    name: string;
  };
  property: {
    id: string;
    name: string;
  };
  resident?: {
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string | null;
      email: string;
    };
  } | null;
}

export interface AdminLedgerItem {
  id: string;
  organizationId: string;
  invoiceNumber: string;
  amount: number; // paise
  platformFee: number; // paise
  transferAmount: number; // paise
  status: string;
  createdAt: string;
  organization: {
    id: string;
    name: string;
  };
}

export interface AdminPendingWorkQueue {
  pendingPayments: AdminPaymentItem[];
  disputedPayments: AdminPaymentItem[];
  unpaidInvoices: Array<{
    id: string;
    invoiceNumber: string;
    amount: number;
    platformFee: number;
    transferAmount: number;
    status: string;
    createdAt: string;
    organization: {
      id: string;
      name: string;
    };
  }>;
}

export interface AdminPayoutAccountItem {
  id: string;
  organizationId: string;
  businessName: string;
  accountNumberMasked: string;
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
  organizationId: string;
  organizationName: string;
  properties: number;
  rooms: number;
  beds: number;
  occupiedBeds: number;
  occupancyRate: number;
  collectedPaise: number;
  pendingPaise: number;
  platformFeesPaise: number;
  openComplaints: number;
  openCases: number;
}

