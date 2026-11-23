# PgInfo Platform Admin Control Plane

A production-grade, secure, multi-tenant administrative SaaS web application built with **Next.js 16 (App Router)**, **TypeScript in strict mode**, **React 19**, **Tailwind CSS v4**, **TanStack Query**, and **Zustand**, strictly integrated with the existing NestJS PgInfo platform administration APIs.

---

## 1. Architectural Highlights

- **Strict Backend-First Integrity:** Every UI view, filter, state transition, and schema strictly reflects the verified backend API contracts and database invariants. No fake endpoints or synthetic data.
- **Integer Paise Financial Precision:** Invariant adherence to the backend's minor-unit financial conventions (integer paise, where ₹1.00 = 100 paise). The frontend strictly handles paise without floating-point math issues.
- **Settled Transaction Immutability:** Confirmed payments and settled invoices cannot be edited or fabricated. Suspicious transactions enter an idempotent investigation case queue.
- **Derived Inventory States:** Bed and room states (`OCCUPIED`, `RESERVED`) are contract-derived and cannot be forced by admin override.
- **Property Archival Guardrails:** Verified backend invariant preventing archival of properties with active tenant residents.
- **KYC Review State Machine:** Enforced state machine transitions (`PENDING` -> `SUBMITTED` -> `VERIFIED` / `REJECTED`) with atomic audit log persistence.
- **Optimistic Concurrency for Platform Settings:** Enforced `expectedVersion` checking on setting modifications to eliminate concurrent update lost updates.
- **Live Database RBAC Enforcement:** Six platform roles (`SUPER_ADMIN`, `OPERATIONS_ADMIN`, `FINANCE_ADMIN`, `SUPPORT_ADMIN`, `ANALYST`, `AUDITOR`) with 22 granular permissions verified on live requests, safeguarding against self-suspension and last super-admin removal.
- **Enterprise Design System:** Restrained brand gold accents, full WCAG 2.2 AA compliant light & dark themes, responsive desktop/tablet/mobile layouts, and RFC 9457 Problem Details error handling.

---

## 2. Technology Stack

- **Framework:** Next.js 16.4.4 (App Router, Turbopack, Standalone SSR/Client architecture)
- **Language:** TypeScript 5.9 (Strict mode enabled)
- **UI & State:** React 19.3.0, Zustand 5.0, TanStack Query 5.105
- **Styling:** Tailwind CSS v4, Centralized Semantic Tokens (`tokens.ts`, `light.ts`, `dark.ts`)
- **Forms & Validation:** React Hook Form 7.91, Zod 4.6, `@hookform/resolvers`
- **Accessible Primitives:** Radix UI Dialog, DropdownMenu, Tabs, Tooltip, Checkbox, Lucide React
- **Test Automation:** Vitest 5.1, React Testing Library, JSDOM

---

## 3. Directory Structure

```text
admin/
├── src/
│   ├── app/                               # Next.js App Router routes
│   │   ├── page.tsx                       # Live platform portfolio dashboard
│   │   ├── login/page.tsx                 # Admin authentication with JWT rotation
│   │   ├── users/page.tsx                 # Cross-tenant users & account lifecycle
│   │   ├── organizations/page.tsx         # Tenant organizations & portfolio size
│   │   ├── properties/page.tsx            # Property inspection & status lifecycle
│   │   ├── inventory/page.tsx             # Rooms & beds capacity & maintenance
│   │   ├── residents/page.tsx             # Resident leases, deposits, rent amounts
│   │   ├── bookings/page.tsx              # Bed reservations & token fee tracking
│   │   ├── complaints/page.tsx            # Support tickets, SLA urgency & timeline
│   │   ├── announcements/page.tsx         # Broadcast announcements monitoring
│   │   ├── finance/
│   │   │   ├── payments/page.tsx          # Real payments register in paise
│   │   │   ├── ledger/page.tsx            # Platform fee & owner transfer ledger
│   │   │   ├── pending/page.tsx           # Pending & disputed exception queue
│   │   │   └── payout-accounts/page.tsx   # Landlord bank accounts & KYC review
│   │   ├── reports/page.tsx               # Portfolio analytics & audited CSV export
│   │   ├── governance/
│   │   │   ├── audit-logs/page.tsx        # Append-only immutable security trail
│   │   │   ├── cases/page.tsx             # Administrative investigation cases
│   │   │   └── settings/page.tsx          # Optimistic versioned platform settings
│   │   └── access/
│   │       └── admins/page.tsx            # Platform administrators & RBAC tiers
│   ├── components/
│   │   ├── ui/                            # Accessible primitives (Button, Input, Badge, Table, Dialog, Card)
│   │   ├── feedback/                      # EmptyState, ErrorPanel, ConfirmDialog, PaginationControls
│   │   ├── layout/                        # AppShell, Sidebar, Header, Breadcrumbs, ThemeToggle
│   │   └── providers.tsx                  # QueryClient, ThemeProvider, AuthProvider
│   ├── lib/
│   │   ├── api-client.ts                  # Centralized fetch client with JWT refresh queue
│   │   ├── auth-context.tsx               # AuthContext, dynamic permissions, live me query
│   │   ├── auth-session.ts                # Session & refresh token management
│   │   ├── errors.ts                      # RFC 9457 error normalization & formatters
│   │   ├── formatters.ts                  # Integer paise to INR & date formatters
│   │   ├── query-client.ts                # TanStack query client & structured queryKeys
│   │   ├── store.ts                       # Zustand client UI state (sidebar, filters)
│   │   └── toast.ts                       # Toast notification store & dispatchers
│   ├── themes/
│   │   ├── tokens.ts                      # Design tokens (brand gold, slate, status)
│   │   ├── light.ts                       # Light theme CSS variable mappings
│   │   ├── dark.ts                        # Dark theme CSS variable mappings
│   │   └── theme-provider.tsx             # Theme context & zero-flash switcher
│   ├── types/
│   │   ├── api.ts                         # Pagination & RFC 9457 Problem Details
│   │   ├── auth.ts                        # Roles, permissions, tokens, admin context
│   │   └── models.ts                      # Business domain entities matching Prisma
│   └── test/                              # Vitest unit & component test suites
├── .env.example                           # Environment configuration template
├── .env.local                             # Local development variables
├── vitest.config.ts                       # Vitest test configuration
└── tsconfig.json                          # TypeScript configuration
```

---

## 4. Setup & Running

### Prerequisites
- Node.js >= 20.x
- pnpm >= 9.x (or pnpm 12)

### 1. Configure the API

The admin app uses the same-origin `/api/v1` proxy. In production, it forwards requests to `https://app.pginfo.business`; in local development, it forwards to `http://127.0.0.1:3009`. Set `PGINFO_BACKEND_ORIGIN` to override the backend origin. The override is read when Next.js builds the app, so redeploy after changing it.

### 2. Install Dependencies
```sh
pnpm install
```

### 3. Development Server
```sh
pnpm run dev --port 3001
```
Open [http://localhost:3001](http://localhost:3001) in your browser.

### 4. Run Test Suites
```sh
pnpm run test
```

### 5. Run Linter
```sh
pnpm run lint
```

### 6. Production Build
```sh
pnpm run build
pnpm run start
```

### 7. Deploy to Vercel

1. Import the repository in Vercel and set **Root Directory** to `admin`.
2. Keep the detected **Next.js** framework and default build settings (`pnpm run build`).
3. Deploy. The production backend origin defaults to `https://app.pginfo.business`, so no API environment variable is required.

To use a different backend, set `PGINFO_BACKEND_ORIGIN` in the Vercel project's Environment Variables for the environments you deploy, then redeploy. Use only the origin (for example, `https://api.example.com`), not the `/api/v1` path; the app adds that path through its proxy.

---

## 5. Security & RBAC Enforcement

The platform admin panel strictly implements live role-based access control based on the six platform roles defined in the backend:
- `SUPER_ADMIN`: Unrestricted platform access across all 22 administrative permissions.
- `OPERATIONS_ADMIN`: Property operations, inventory, residents, bookings, and support tickets.
- `FINANCE_ADMIN`: Payments, platform ledger, pending queues, payout KYC review, and financial reports.
- `SUPPORT_ADMIN`: User support tickets, announcements, and investigation cases.
- `ANALYST`: Read-only access to portfolio analytics, inventory, and dashboards.
- `AUDITOR`: Read-only compliance access to audit logs, platform settings, and transaction records.

Every destructive operation (user deactivation, organization suspension, property status modification, room/bed state changes, payout KYC transitions, and setting updates) requires an explicit, audited reason of at least 5 characters, persisted atomically to the immutable `AuditLog` table.
