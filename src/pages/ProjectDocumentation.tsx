import { useState } from "react";
import { motion } from "framer-motion";
import { Download, ArrowLeft, ChevronDown, ChevronRight, FileText, Database, Shield, Server, Layout, Users, FolderOpen, ClipboardCheck, Ticket, KeyRound, Receipt, Fingerprint, Mail, Globe, Layers, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface DocSection {
  id: string;
  title: string;
  icon: any;
  content: string;
}

const sections: DocSection[] = [
  {
    id: "overview",
    title: "1. Project Overview",
    icon: Globe,
    content: `AuditBaZe is a Corporate Compliance Management SaaS Platform designed for Chartered Accountants (CAs) and accounting firms to manage:

• Client & Business Management
• Compliance Tracking & Automation
• Document Storage & Organization
• Secure Credential Management
• Invoice Generation (GST-compliant)
• Ticket/Work Management
• DSC (Digital Signature Certificate) Tracking

The platform supports three user roles:
─────────────────────────────────────
ADMIN (CA / Firm Owner)
  → Full system access
  → Manage all clients, employees, businesses
  → Configure system settings
  → Generate invoices, manage compliance

EMPLOYEE (Staff Member)
  → Access assigned clients only
  → Upload documents, manage tickets
  → View compliance tasks
  → Limited permissions based on module access

CLIENT (Business Owner)
  → View own business data only
  → Download documents shared with them
  → View compliance status
  → Access invoices and tickets
─────────────────────────────────────`,
  },
  {
    id: "tech-stack",
    title: "2. Technology Stack",
    icon: Layers,
    content: `FRONTEND
═══════════════════════════════════════
Framework:      React 18 + TypeScript
Build Tool:     Vite (fast HMR, optimized builds)
Styling:        Tailwind CSS + shadcn/ui components
Animations:     Framer Motion (page transitions, micro-interactions)
State Mgmt:     React Query (TanStack) for server state
Routing:        React Router DOM v6
Forms:          React Hook Form + Zod validation
Charts:         Recharts (dashboard analytics)
Notifications:  Sonner (toast notifications)

BACKEND (Lovable Cloud / Supabase)
═══════════════════════════════════════
Database:       PostgreSQL (managed)
Auth:           Supabase Auth (OTP-based login)
Storage:        Supabase Storage (document files)
Edge Functions: Deno-based serverless functions
Real-time:      Supabase Realtime (live updates)
Security:       Row Level Security (RLS) policies

DEPLOYMENT
═══════════════════════════════════════
Hosting:        Lovable Cloud (auto-deploy)
CDN:            Global edge network
SSL:            Auto-provisioned HTTPS`,
  },
  {
    id: "architecture",
    title: "3. System Architecture",
    icon: Server,
    content: `THREE-LAYER ARCHITECTURE
═══════════════════════════════════════

┌─────────────────────────────────────┐
│         PRESENTATION LAYER          │
│    React + TypeScript + Tailwind    │
│                                     │
│  Pages:                             │
│  ├─ Landing Page (/)                │
│  ├─ Login (/login)                  │
│  ├─ Admin Dashboard (/admin)        │
│  ├─ Employee Dashboard (/employee)  │
│  ├─ Client Dashboard (/client)      │
│  └─ Document Viewer (/share/:token) │
└──────────────┬──────────────────────┘
               │ HTTPS / REST API
┌──────────────▼──────────────────────┐
│          API / LOGIC LAYER          │
│     Supabase Client SDK + Edge Fn   │
│                                     │
│  Edge Functions:                    │
│  ├─ admin-create-user               │
│  ├─ send-otp                        │
│  ├─ document-request                │
│  ├─ document-share                  │
│  ├─ compliance-reminder             │
│  └─ compliance-cron                 │
└──────────────┬──────────────────────┘
               │ SQL / RLS
┌──────────────▼──────────────────────┐
│          DATA LAYER                 │
│     PostgreSQL + Storage Buckets    │
│                                     │
│  18 Tables + RLS Policies           │
│  1 Storage Bucket (documents)       │
│  14 Database Functions              │
│  6 Database Triggers                │
└─────────────────────────────────────┘

REQUEST FLOW:
  User Action → React Component → Supabase SDK
    → RLS Policy Check → PostgreSQL Query
    → Response → React Query Cache → UI Update`,
  },
  {
    id: "auth",
    title: "4. Authentication System",
    icon: Shield,
    content: `AUTHENTICATION FLOW
═══════════════════════════════════════

Step 1: User enters email + password
Step 2: System verifies credentials
Step 3: 6-digit OTP sent to email via Supabase Auth
Step 4: User enters OTP code
Step 5: Token verified → Session created
Step 6: Role-based redirect:
        Admin    → /admin
        Employee → /employee
        Client   → /client

SECURITY FEATURES:
─────────────────────────────────────
• JWT-based session tokens (auto-refresh)
• Email OTP verification (not magic links)
• Password hashing (bcrypt via Supabase)
• Session persistence in localStorage
• Protected routes with role checking
• Auto-logout on token expiry

ROLE-BASED ACCESS CONTROL (RBAC):
─────────────────────────────────────
• Roles stored in separate 'user_roles' table
• 'app_role' enum: admin | employee | client
• has_role() security definer function
• Every table has RLS policies per role
• Module-level permissions via user_module_permissions

NEW USER CREATION:
─────────────────────────────────────
• Admin creates users via admin-create-user Edge Function
• Database trigger auto-creates profile + role on signup
• Employee gets assigned to specific clients
• Client gets linked to specific businesses`,
  },
  {
    id: "database",
    title: "5. Database Schema",
    icon: Database,
    content: `DATABASE TABLES (18 Total)
═══════════════════════════════════════

CORE TABLES:
─────────────────────────────────────
clients
  id (UUID, PK), client_name, email, phone, status,
  has_missing_docs, created_at, updated_at

businesses
  id (UUID, PK), client_id (FK→clients), business_name,
  business_type, gst_number, pan_number, phone, email,
  status, has_missing_docs, deleted_at (soft delete)

profiles
  id (UUID, PK), user_id (FK→auth.users), full_name,
  role, client_id (FK→clients), phone, account_status

user_roles
  id (UUID, PK), user_id (FK→auth.users),
  role (app_role enum: admin|employee|client)

DOCUMENT TABLES:
─────────────────────────────────────
document_folders
  id, business_id (FK→businesses), folder_name

document_subfolders
  id, folder_id (FK→document_folders),
  subfolder_name, is_required

document_files
  id, subfolder_id (FK→document_subfolders),
  file_name, file_path, file_size, mime_type,
  status, uploaded_at, deleted_at

document_requests
  id, client_id, business_id, subfolder_id,
  document_name, requested_by, status, fulfilled_at

document_shares
  id, file_id, shared_by, shared_with, permission

document_share_links
  id, file_id, token, created_by, expires_at,
  permission, accessed_at

COMPLIANCE TABLE:
─────────────────────────────────────
compliance
  id, business_id (FK→businesses), compliance_type,
  frequency, last_filed_date, next_due_date, status,
  is_required, assigned_employee_id, notes,
  completed_by, completed_at, uploaded_document,
  reminder_sent_days[], expiry_date

TICKET & INVOICE TABLES:
─────────────────────────────────────
tickets
  id, ticket_number (auto: TKT-XXXXX), client_id,
  business_id, work_type, description, work_date,
  assigned_employee_id, amount, status

invoices
  id, invoice_number (auto: INV-XXXXXX), client_id,
  invoice_date, due_date, subtotal, tax_rate,
  tax_amount, total_amount, status, notes,
  company_name, company_address, company_gst, company_pan

invoice_items
  id, invoice_id (FK→invoices), ticket_id (FK→tickets),
  description, work_date, amount

CREDENTIAL TABLES:
─────────────────────────────────────
credentials
  id, client_id, business_id, credential_name,
  username, encrypted_password, website, notes

credential_access_logs
  id, credential_id, user_id, action, ip_address

ACCESS CONTROL TABLES:
─────────────────────────────────────
employee_client_assignments
  id, employee_user_id, client_id

user_business_access
  id, user_id, business_id

user_module_permissions
  id, user_id, module, can_view, can_create,
  can_edit, can_delete, can_share

OTHER TABLES:
─────────────────────────────────────
notifications
  id, user_id, title, message, type, is_read, link

activity_logs
  id, action, detail, entity_type, entity_id

alert_logs
  id, user_id, alert_date, shown_at

dashboard_stats
  id, total_clients, total_businesses,
  avg_compliance_health, overdue_count, missing_doc_count

otp_codes
  id, email, code, purpose, expires_at, used`,
  },
  {
    id: "db-functions",
    title: "6. Database Functions & Triggers",
    icon: Zap,
    content: `DATABASE FUNCTIONS (14 Total)
═══════════════════════════════════════

SECURITY FUNCTIONS:
─────────────────────────────────────
has_role(_user_id, _role)
  → Returns boolean. Checks if user has given role.
  → SECURITY DEFINER (bypasses RLS)

get_user_client_id(_user_id)
  → Returns UUID. Gets client_id from profiles table.

is_employee_assigned_to_client(_user_id, _client_id)
  → Returns boolean. Checks assignment table.

user_has_business_access(_user_id, _business_id)
  → Returns boolean. Checks user_business_access table.

COMPLIANCE FUNCTIONS:
─────────────────────────────────────
get_compliance_health(p_business_id)
  → Returns percentage of completed vs required tasks.

update_compliance_statuses()
  → Auto-marks tasks as 'Overdue' or 'Due Soon'
  → Based on next_due_date vs current date.

DASHBOARD FUNCTIONS:
─────────────────────────────────────
refresh_dashboard_stats()
  → Recalculates total clients, businesses,
    compliance health, overdue count, missing docs.

recompute_missing_doc_flags()
  → Scans all required subfolders for missing files.
  → Updates has_missing_docs on businesses and clients.

AUTOMATION TRIGGERS:
─────────────────────────────────────
handle_new_user() [ON auth.users INSERT]
  → Auto-creates profile and user_role entry.
  → Reads role from user metadata.

auto_create_document_structure() [ON businesses INSERT]
  → Creates document_folder for new business.
  → Creates 9 preset subfolders:
    GST, ITR, PAN, PT, Aadhaar, Bank Details,
    Incorporation, Compliance, Other Documents.

auto_create_compliance() [ON businesses INSERT]
  → Creates 5 default compliance schedules:
    GST (Monthly), ITR (Yearly), PT (Monthly),
    TDS (Quarterly), ROC (Yearly).

auto_update_folder_name() [ON businesses UPDATE]
  → Syncs folder name when business name changes.

set_ticket_number() [ON tickets INSERT]
  → Auto-generates TKT-XXXXX sequence.

set_invoice_number() [ON invoices INSERT]
  → Auto-generates INV-XXXXXX sequence.

prevent_client_delete_with_businesses() [ON clients DELETE]
  → Blocks deletion if client has active businesses.

cleanup_expired_otps()
  → Removes OTP codes older than 1 hour.`,
  },
  {
    id: "rls",
    title: "7. Row Level Security (RLS)",
    icon: Shield,
    content: `ROW LEVEL SECURITY POLICIES
═══════════════════════════════════════

Every table has RLS enabled with role-based policies.

PATTERN:
─────────────────────────────────────
• Admin: Full CRUD access on all tables
• Employee: View/manage only assigned clients' data
• Client: View only own data

EXAMPLE (businesses table):
─────────────────────────────────────
Admin:
  ALL → has_role(auth.uid(), 'admin')

Employee SELECT:
  → has_role(auth.uid(), 'employee')
    AND is_employee_assigned_to_client(auth.uid(), client_id)

Employee UPDATE:
  → Same as SELECT

Client SELECT:
  → has_role(auth.uid(), 'client')
    AND user_has_business_access(auth.uid(), id)

DOCUMENT FILES (complex nested):
─────────────────────────────────────
Employee can only view/upload files where:
  document_files → subfolder → folder → business → client
  AND employee is assigned to that client.

Client can only view files where:
  user_has_business_access(auth.uid(), folder.business_id)

SECURITY NOTES:
─────────────────────────────────────
• All security functions use SECURITY DEFINER
• search_path explicitly set to 'public'
• Prevents privilege escalation
• Roles stored in user_roles table (NOT profiles)
• No client-side role checks for authorization`,
  },
  {
    id: "modules",
    title: "8. Application Modules",
    icon: Layout,
    content: `ADMIN DASHBOARD MODULES
═══════════════════════════════════════

1. DASHBOARD HOME
   File: src/components/admin/DashboardHome.tsx
   → Stats cards (clients, businesses, compliance health)
   → Overdue compliance alerts
   → Recent activity feed
   → Smart alert system (once per day per user)

2. USERS & CLIENTS
   File: src/components/admin/UsersClients.tsx
   → Create Admin/Employee/Client users
   → Manage client records (CRUD)
   → Assign employees to clients
   → View client details & businesses

3. BUSINESS MANAGEMENT
   Files: src/components/admin/BusinessManagement.tsx
          src/components/admin/BusinessDetailPage.tsx
   → Create/edit businesses under clients
   → GST/PAN validation
   → Soft-delete with cascade protection
   → Auto-creates document folders + compliance

4. DOCUMENT MANAGEMENT
   File: src/components/admin/DocumentModule.tsx
   → Client → Business → Folder → Subfolder hierarchy
   → Upload/Download/Delete files
   → Required document indicators (red dots)
   → Request Mail feature (email client for docs)
   → Share documents via secure links
   → Compliance upload popup integration

5. COMPLIANCE CENTER
   File: src/components/admin/ComplianceModule.tsx
   → Calendar view of due dates
   → Status tracking: Upcoming/Due Soon/Overdue/Completed
   → Auto-status updates based on dates
   → Mark completed with user name tracking
   → Health percentage per business
   → Reminder system

6. TICKET SYSTEM
   File: src/components/admin/TicketModule.tsx
   → Create work tickets per client/business
   → Auto-numbered (TKT-XXXXX)
   → Status: Pending/In Progress/Completed
   → Assign to employees
   → Amount tracking for invoicing

7. INVOICE SETTINGS & BILLING
   File: src/components/admin/InvoiceModule.tsx
   → Company billing configuration
   → Generate invoices from completed tickets
   → Professional GST Tax Invoice layout:
     - TAX INVOICE header with "Original for Recipient"
     - Company details + GSTIN/PAN
     - Bill To / Ship To sections
     - Items table with HSN/SAC codes
     - CGST/SGST breakdown
     - HSN-wise tax summary table
     - Total in words
     - Bank details + Terms & Conditions
     - Dual signature areas
   → Print/PDF export
   → WhatsApp share
   → Mark Paid/Partially Paid

8. CREDENTIAL MANAGER
   File: src/components/admin/CredentialManager.tsx
   → Store client portal credentials securely
   → Encrypted password storage
   → Access logging (who viewed/copied)
   → Website links for quick access

9. DSC MANAGEMENT
   File: src/components/admin/DSCManagementModule.tsx
   → Track Digital Signature Certificates
   → Expiry monitoring
   → Assignment to businesses

10. ROLES & PERMISSIONS
    File: src/components/admin/RolesPermissions.tsx
    → Module-level permission matrix
    → Per-user: can_view, can_create, can_edit,
      can_delete, can_share

11. CLIENT MODULES (Business View)
    File: src/components/admin/ClientBusinessView.tsx
    → Client-facing module configuration
    → Control what clients see in their dashboard`,
  },
  {
    id: "edge-functions",
    title: "9. Edge Functions (Backend)",
    icon: Server,
    content: `EDGE FUNCTIONS
═══════════════════════════════════════

1. admin-create-user
   Path: supabase/functions/admin-create-user/index.ts
   Purpose: Create new users with roles
   Flow:
     → Verify caller is admin (check user_roles)
     → Create auth user via supabase.auth.admin
     → Profile + role auto-created by DB trigger
     → For employees: create client assignments
     → For clients: create business access entries
   Security: Service role key, admin verification

2. send-otp
   Path: supabase/functions/send-otp/index.ts
   Purpose: Legacy OTP sending (now uses Supabase Auth native)
   Note: signInWithOtp() handles email delivery directly

3. document-request
   Path: supabase/functions/document-request/index.ts
   Purpose: Log document request + notify client
   Flow:
     → Insert into document_requests table
     → Create notification for client user
     → Log activity
   Triggered by: "Request Mail" button in Documents module

4. document-share
   Path: supabase/functions/document-share/index.ts
   Purpose: Create secure share links for documents
   Flow:
     → Generate unique token
     → Insert into document_share_links (24hr expiry)
     → Return shareable URL (/share/:token)

5. compliance-reminder
   Path: supabase/functions/compliance-reminder/index.ts
   Purpose: Send completion notifications
   Flow:
     → Called when compliance marked complete
     → Creates notification for client
     → Logs activity with user name + timestamp

6. compliance-cron
   Path: supabase/functions/compliance-cron/index.ts
   Purpose: Scheduled compliance status updates
   Flow:
     → Calls update_compliance_statuses()
     → Calls recompute_missing_doc_flags()
     → Calls refresh_dashboard_stats()`,
  },
  {
    id: "file-storage",
    title: "10. File Storage System",
    icon: FolderOpen,
    content: `STORAGE CONFIGURATION
═══════════════════════════════════════

Bucket: "documents" (Private)
RLS: Controlled via document_files table policies

UPLOAD PATH STRUCTURE:
─────────────────────────────────────
documents/
  └─ {business_id}/
       └─ {subfolder_id}/
            └─ {timestamp}_{filename}

Example:
  documents/abc123/def456/1709876543_gst_return.pdf

SUPPORTED FORMATS:
─────────────────────────────────────
• PDF (.pdf)
• Images (.png, .jpg, .jpeg)
• Excel (.xls, .xlsx)
• Word (.doc, .docx)

DOCUMENT SHARING:
─────────────────────────────────────
• Share via direct user assignment (document_shares)
• Share via public link with token (document_share_links)
• Links expire after 24 hours
• Public viewer at /share/:token
• Supports preview for PDF, images, and Office files

DOCUMENT HIERARCHY:
─────────────────────────────────────
Client
  └─ Business
       └─ Document Folder (auto-named = business name)
            └─ Subfolders (9 preset):
                 ├─ GST (Required)
                 ├─ ITR (Required)
                 ├─ PAN (Required)
                 ├─ PT (Required)
                 ├─ Aadhaar (Required)
                 ├─ Bank Details (Required)
                 ├─ Incorporation (Required)
                 ├─ Compliance (Required)
                 └─ Other Documents (Optional)`,
  },
  {
    id: "project-structure",
    title: "11. Project File Structure",
    icon: FileText,
    content: `PROJECT DIRECTORY
═══════════════════════════════════════

src/
├─ App.tsx                    # Root routes configuration
├─ main.tsx                   # Entry point
├─ index.css                  # Global styles + design tokens
│
├─ pages/
│   ├─ Index.tsx              # Landing page
│   ├─ Login.tsx              # Auth login + OTP
│   ├─ ForgotPassword.tsx     # Password reset request
│   ├─ ResetPassword.tsx      # New password form
│   ├─ AuthCallback.tsx       # OAuth callback handler
│   ├─ AdminDashboard.tsx     # Admin portal (all modules)
│   ├─ EmployeeDashboard.tsx  # Employee portal
│   ├─ ClientDashboard.tsx    # Client portal
│   ├─ DocumentViewer.tsx     # Public share viewer
│   ├─ ProjectDocumentation.tsx # This documentation page
│   └─ NotFound.tsx           # 404 page
│
├─ components/
│   ├─ admin/
│   │   ├─ AdminSidebar.tsx       # Navigation sidebar
│   │   ├─ DashboardHome.tsx      # Stats & alerts
│   │   ├─ UsersClients.tsx       # User management
│   │   ├─ BusinessManagement.tsx # Business CRUD
│   │   ├─ BusinessDetailPage.tsx # Business details
│   │   ├─ DocumentModule.tsx     # Document management
│   │   ├─ ComplianceModule.tsx   # Compliance center
│   │   ├─ ComplianceCalendar.tsx # Calendar view
│   │   ├─ ComplianceUploadPopup.tsx # Upload linking
│   │   ├─ TicketModule.tsx       # Work tickets
│   │   ├─ InvoiceModule.tsx      # Invoice & billing
│   │   ├─ CredentialManager.tsx  # Password vault
│   │   ├─ DSCManagementModule.tsx # DSC tracking
│   │   ├─ RolesPermissions.tsx   # Access control
│   │   ├─ ClientBusinessView.tsx # Client module config
│   │   ├─ ClientList.tsx         # Client listing
│   │   ├─ DocumentShareDialog.tsx # Share modal
│   │   ├─ SmartAlertDialog.tsx   # Daily alert popup
│   │   └─ PermissionManager.tsx  # Permission matrix
│   │
│   ├─ landing/
│   │   ├─ Navbar.tsx
│   │   ├─ HeroSection.tsx
│   │   ├─ FeaturesSection.tsx
│   │   ├─ HowItWorksSection.tsx
│   │   ├─ SecuritySection.tsx
│   │   ├─ ProductDemo.tsx
│   │   ├─ CTASection.tsx
│   │   ├─ Footer.tsx
│   │   └─ ParticleNetwork.tsx
│   │
│   ├─ login/
│   │   └─ OTPVerification.tsx
│   │
│   ├─ ui/                    # shadcn/ui components
│   │   ├─ button.tsx, dialog.tsx, input.tsx...
│   │   └─ (40+ UI primitives)
│   │
│   ├─ GlobalSearch.tsx
│   ├─ NavLink.tsx
│   └─ ProtectedRoute.tsx
│
├─ lib/
│   ├─ auth-context.tsx       # Auth state provider
│   ├─ supabase-types.ts      # TypeScript interfaces
│   ├─ mock-auth.ts           # Dev auth helpers
│   └─ utils.ts               # Utility functions (cn)
│
├─ integrations/
│   └─ supabase/
│       ├─ client.ts          # Supabase SDK client
│       └─ types.ts           # Auto-generated DB types
│
└─ hooks/
    ├─ use-mobile.tsx         # Mobile detection
    └─ use-toast.ts           # Toast notifications

supabase/
├─ config.toml                # Supabase configuration
├─ functions/
│   ├─ admin-create-user/index.ts
│   ├─ send-otp/index.ts
│   ├─ document-request/index.ts
│   ├─ document-share/index.ts
│   ├─ compliance-reminder/index.ts
│   └─ compliance-cron/index.ts
└─ migrations/                # SQL migration files`,
  },
  {
    id: "design-system",
    title: "12. Design System & Styling",
    icon: Layout,
    content: `DESIGN TOKENS (CSS Variables)
═══════════════════════════════════════

Defined in: src/index.css + tailwind.config.ts

COLOR PALETTE:
─────────────────────────────────────
Primary (Navy):     #0B3D4F  → Sidebar, topbar, buttons
Accent (Teal):      #1E6FA8  → Highlights, active states
Background:         #F4F6F9  → Page background
Card:               #FFFFFF  → Content cards
Foreground:         #1a1a2e  → Text color
Muted:              #64748b  → Secondary text
Success:            Green    → Completed, positive
Warning:            Amber    → Due soon, attention
Destructive:        Red      → Overdue, errors

TYPOGRAPHY:
─────────────────────────────────────
Primary Font:   Plus Jakarta Sans
Fallback:       system-ui, sans-serif
Border Radius:  10px (strict)
Card Shadows:   Subtle elevation on hover

UI COMPONENTS (shadcn/ui):
─────────────────────────────────────
• Button (7 variants: default, destructive, outline,
  secondary, ghost, link, hero)
• Dialog, Sheet, Drawer (modals)
• Select, Input, Textarea (forms)
• Table, Tabs, Accordion (data display)
• Toast, Sonner (notifications)
• Calendar, Popover (date picking)
• Badge, Avatar (status indicators)

ANIMATIONS (Framer Motion):
─────────────────────────────────────
• Page transitions (fade + slide)
• Sidebar active indicator (spring)
• Card hover elevations
• Modal enter/exit
• Loading spinners
• Particle network (landing page)`,
  },
  {
    id: "api-routes",
    title: "13. API Routes & Endpoints",
    icon: Globe,
    content: `FRONTEND ROUTES
═══════════════════════════════════════

PUBLIC ROUTES:
  /                   → Landing page
  /login              → Login + OTP verification
  /forgot-password    → Password reset request
  /reset-password     → Set new password
  /auth/callback      → OAuth redirect handler
  /share/:token       → Public document viewer
  /docs               → Project documentation (this page)

PROTECTED ROUTES (require auth):
  /admin              → Admin dashboard (role: admin)
  /employee           → Employee dashboard (role: employee)
  /client             → Client dashboard (role: client)

SUPABASE API ENDPOINTS (auto-generated):
═══════════════════════════════════════
Base URL: [SUPABASE_URL]/rest/v1/

GET    /clients          → List clients
POST   /clients          → Create client
PATCH  /clients?id=eq.X  → Update client
DELETE /clients?id=eq.X  → Delete client

(Same pattern for all 18 tables)

EDGE FUNCTION ENDPOINTS:
═══════════════════════════════════════
POST /functions/v1/admin-create-user
POST /functions/v1/send-otp
POST /functions/v1/document-request
POST /functions/v1/document-share
POST /functions/v1/compliance-reminder
POST /functions/v1/compliance-cron

STORAGE ENDPOINTS:
═══════════════════════════════════════
POST   /storage/v1/object/documents/{path}  → Upload
GET    /storage/v1/object/documents/{path}  → Download
DELETE /storage/v1/object/documents/{path}  → Delete`,
  },
  {
    id: "security",
    title: "14. Security Implementation",
    icon: Shield,
    content: `SECURITY MEASURES
═══════════════════════════════════════

AUTHENTICATION:
─────────────────────────────────────
• Supabase Auth with JWT tokens
• 6-digit OTP email verification
• Auto-refresh tokens
• Persistent sessions via localStorage
• Role verification on every route

AUTHORIZATION (RLS):
─────────────────────────────────────
• Every table has Row Level Security enabled
• SECURITY DEFINER functions for role checks
• Multi-level access: Admin > Employee > Client
• Employee restricted to assigned clients only
• Client restricted to assigned businesses only

DATA PROTECTION:
─────────────────────────────────────
• Credentials encrypted at database level
• Passwords never stored in plaintext
• Access logs for credential viewing
• Soft delete for businesses (preserve history)
• Document share links expire in 24 hours

NETWORK SECURITY:
─────────────────────────────────────
• HTTPS everywhere (auto SSL)
• CORS configured per project
• API keys: only anon (publishable) key in frontend
• Service role key only in Edge Functions
• Secrets stored in Supabase Vault

INPUT VALIDATION:
─────────────────────────────────────
• GST number format validation
• PAN number format validation
• Zod schema validation on forms
• SQL injection prevention (parameterized queries)
• XSS prevention (React auto-escaping)`,
  },
  {
    id: "workflows",
    title: "15. Key Business Workflows",
    icon: ClipboardCheck,
    content: `WORKFLOW 1: Client Onboarding
═══════════════════════════════════════
1. Admin creates client record
2. Admin creates business under client
3. DB trigger auto-creates:
   → Document folder + 9 subfolders
   → 5 compliance schedules
4. Admin creates client user account
5. Admin assigns business access
6. Client receives OTP email, logs in
7. Client sees their dashboard

WORKFLOW 2: Document Collection
═══════════════════════════════════════
1. Admin/Employee views document module
2. Red dots show missing required documents
3. Click "Request Mail" → sends email to client
4. Request logged in document_requests table
5. Client uploads document
6. Status changes, red dot disappears
7. If compliance task exists → popup to mark complete

WORKFLOW 3: Compliance Cycle
═══════════════════════════════════════
1. Business created → 5 compliance tasks auto-created
2. Cron job checks dates daily:
   → 7 days away → "Due Soon"
   → Past due → "Overdue"
3. Admin/Employee works on compliance
4. Mark as "Completed" → logs user name + timestamp
5. Notification sent to client
6. Next due date calculated based on frequency
7. Dashboard health score updates

WORKFLOW 4: Invoice Generation
═══════════════════════════════════════
1. Admin goes to Invoice Settings
2. Selects client
3. System shows completed tickets
4. Admin selects tickets to include
5. Tax rate applied (CGST + SGST split)
6. Click "Generate Invoice"
7. Invoice saved with auto-number (INV-XXXXXX)
8. Professional GST Tax Invoice viewable
9. Print/PDF, WhatsApp share, or mark as Paid

WORKFLOW 5: Ticket Lifecycle
═══════════════════════════════════════
1. Admin creates ticket for client/business
2. Auto-numbered TKT-XXXXX
3. Assigned to employee (optional)
4. Status: Pending → In Progress → Completed
5. Completed tickets available for invoicing
6. Amount tracked per ticket`,
  },
  {
    id: "s3-architecture",
    title: "16. File Storage Architecture (S3 / Cloud Storage)",
    icon: FolderOpen,
    content: `DOCUMENT STORAGE ARCHITECTURE
═══════════════════════════════════════

OVERVIEW:
─────────────────────────────────────
For production deployment with Amazon S3 or compatible
object storage (MinIO, Cloudflare R2, etc.)

BUCKET STRUCTURE:
─────────────────────────────────────
  ca-docvault-documents/          ← Private bucket
    └─ {client_id}/
         └─ {business_id}/
              └─ {subfolder_type}/
                   └─ {timestamp}_{original_filename}

  ca-docvault-dsc/                ← Private bucket
    └─ {business_id}/
         └─ {dsc_id}_{certificate_name}.pfx

UPLOAD FLOW:
─────────────────────────────────────
1. Frontend requests pre-signed upload URL from API
2. API generates S3 pre-signed PUT URL (expires 15 min)
3. Frontend uploads file directly to S3 via PUT
4. API receives confirmation webhook or polls S3
5. File metadata saved to document_files table:
   → file_name, file_path (S3 key), file_size,
     mime_type, subfolder_id, status

DOWNLOAD FLOW:
─────────────────────────────────────
1. User requests document download
2. API checks RLS/permission:
   → Admin: always allowed
   → Employee: check employee_client_assignments
   → Client: check user_business_access
3. API generates pre-signed GET URL (expires 1 hour)
4. Frontend redirects user to signed URL

SHARE LINK FLOW:
─────────────────────────────────────
1. Admin/Employee creates share link
2. Token generated + stored in document_share_links
3. Public URL: /share/{token}
4. Viewer fetches file via token → API validates expiry
5. API returns pre-signed S3 URL → renders in viewer

ACCESS CONTROL:
─────────────────────────────────────
• All buckets are PRIVATE (no public access)
• Pre-signed URLs used for all operations
• URL expiry: Upload (15 min), Download (1 hour)
• Share links expire in 24 hours
• Server-side permission check before URL generation

S3 IAM POLICY:
─────────────────────────────────────
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::ca-docvault-documents/*",
        "arn:aws:s3:::ca-docvault-dsc/*"
      ]
    }
  ]
}

FILE VALIDATION:
─────────────────────────────────────
• Max file size: 25MB
• Allowed MIME types:
  application/pdf, image/png, image/jpeg,
  application/vnd.ms-excel,
  application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,
  application/msword,
  application/vnd.openxmlformats-officedocument.wordprocessingml.document
• Virus scanning recommended via S3 event trigger`,
  },
  {
    id: "backend-guide",
    title: "17. Backend Implementation Guide",
    icon: Server,
    content: `STEP-BY-STEP BACKEND SETUP
═══════════════════════════════════════

STEP 1: DATABASE SETUP (PostgreSQL 15+)
─────────────────────────────────────
1. Create PostgreSQL database: ca_docvault
2. Run migration scripts in order:
   → 001_create_enums.sql (app_role enum)
   → 002_create_core_tables.sql (clients, businesses, profiles)
   → 003_create_document_tables.sql (folders, subfolders, files)
   → 004_create_compliance.sql
   → 005_create_tickets_invoices.sql
   → 006_create_credentials.sql
   → 007_create_access_tables.sql
   → 008_create_functions_triggers.sql
   → 009_enable_rls.sql
3. Seed initial admin user

STEP 2: AUTHENTICATION (JWT-based)
─────────────────────────────────────
1. Implement user registration endpoint
2. Hash passwords with bcrypt (salt rounds: 12)
3. JWT token generation:
   → Payload: { user_id, role, email }
   → Expiry: 24 hours (access), 7 days (refresh)
4. OTP system:
   → Generate 6-digit code
   → Store in otp_codes table (10 min expiry)
   → Send via email (SMTP / SendGrid / SES)
5. Middleware: Extract + verify JWT on every request
6. Role extraction from user_roles table

STEP 3: ROLE & PERMISSION SYSTEM
─────────────────────────────────────
1. Create middleware: checkRole('admin')
2. Create middleware: checkPermission('documents', 'can_edit')
3. Admin bypasses all permission checks
4. Employee: verify assignment via employee_client_assignments
5. Client: verify access via user_business_access
6. Module permissions from user_module_permissions table

STEP 4: DOCUMENT UPLOAD API
─────────────────────────────────────
1. POST /api/documents/upload
   → Validate file type + size
   → Generate S3 key: {client_id}/{business_id}/{subfolder}/{timestamp}_{name}
   → Upload to S3 using AWS SDK
   → Save metadata to document_files table
   → Return file record

2. POST /api/documents/request-upload-url
   → Generate pre-signed PUT URL
   → Return URL + S3 key for direct upload

3. GET /api/documents/download/:id
   → Check user permissions (RLS equivalent)
   → Generate pre-signed GET URL
   → Return signed URL

STEP 5: CONNECT S3 STORAGE
─────────────────────────────────────
1. Install AWS SDK: npm install @aws-sdk/client-s3
2. Configure credentials:
   → AWS_ACCESS_KEY_ID
   → AWS_SECRET_ACCESS_KEY
   → AWS_REGION
   → S3_BUCKET_NAME
3. Create S3 client singleton
4. Implement upload, download, delete functions
5. Set up CORS on S3 bucket for direct uploads
6. Enable versioning for document history (optional)

STEP 6: INVOICE SYSTEM
─────────────────────────────────────
1. POST /api/invoices
   → Accept ticket IDs + tax rate
   → Calculate subtotal from tickets
   → Apply CGST + SGST (equal split)
   → Auto-generate invoice_number (INV-XXXXXX)
   → Save invoice + invoice_items
2. GET /api/invoices/:id/pdf
   → Generate PDF using Puppeteer or PDFKit
   → Use invoice template matching frontend design
   → Return PDF blob
3. POST /api/invoices/:id/send
   → Attach PDF to email
   → Send to client email via SMTP

STEP 7: NOTIFICATION SYSTEM
─────────────────────────────────────
1. Database notifications (stored in notifications table)
2. Real-time: Use WebSocket or SSE for live updates
3. Email notifications:
   → Document requests → client email
   → Compliance reminders → admin/employee email
   → Invoice generated → client email
4. Scheduled jobs (cron):
   → Daily: update_compliance_statuses()
   → Daily: recompute_missing_doc_flags()
   → Daily: refresh_dashboard_stats()
   → Daily: cleanup_expired_otps()`,
  },
  {
    id: "api-service-docs",
    title: "18. API Service Architecture",
    icon: Globe,
    content: `API SERVICE FILES
═══════════════════════════════════════

The project includes placeholder API service files
located in src/api/ for backend integration:

src/api/
├─ authService.ts         # Authentication endpoints
├─ clientService.ts       # Client & Business CRUD
├─ documentService.ts     # Document upload/download/share
├─ invoiceService.ts      # Invoice generation & PDF
├─ ticketService.ts       # Ticket lifecycle
├─ notificationService.ts # Notification management
├─ credentialService.ts   # Credential vault
└─ dscService.ts          # DSC certificate management

AUTHENTICATION API:
─────────────────────────────────────
POST /api/auth/login
  Request:  { email, password }
  Response: { token, user: { id, email, role } }

POST /api/auth/send-otp
  Request:  { email }
  Response: { success: true }

POST /api/auth/verify-otp
  Request:  { email, otp }
  Response: { session_token }

POST /api/auth/logout
  Response: { success: true }

CLIENT MANAGEMENT API:
─────────────────────────────────────
GET    /api/clients
POST   /api/clients          { client_name, email, phone }
GET    /api/clients/:id
PUT    /api/clients/:id      { client_name?, email?, phone? }
DELETE /api/clients/:id

GET    /api/clients/:id/businesses
POST   /api/businesses        { client_id, business_name, ... }
PUT    /api/businesses/:id
DELETE /api/businesses/:id    (soft delete)

DOCUMENT API:
─────────────────────────────────────
GET    /api/documents/folders?business_id=xxx
GET    /api/documents/subfolders?folder_id=xxx
GET    /api/documents/files?subfolder_id=xxx
POST   /api/documents/upload      (multipart/form-data)
DELETE /api/documents/files/:id
POST   /api/documents/request     { client_id, document_name }
POST   /api/documents/share       { file_id, shared_with }
POST   /api/documents/share-link  { file_id, expires_hours }
GET    /api/documents/download/:id → { signed_url }

INVOICE API:
─────────────────────────────────────
GET    /api/invoices
GET    /api/invoices/:id
POST   /api/invoices         { client_id, items[], tax_rate }
PUT    /api/invoices/:id/status { status }
GET    /api/invoices/:id/pdf → Blob
POST   /api/invoices/:id/send { email }

TICKET API:
─────────────────────────────────────
GET    /api/tickets
GET    /api/tickets/:id
POST   /api/tickets          { client_id, work_type, amount }
PUT    /api/tickets/:id
PUT    /api/tickets/:id/status { status }
DELETE /api/tickets/:id

CREDENTIAL API:
─────────────────────────────────────
GET    /api/credentials?client_id=xxx
POST   /api/credentials      { client_id, credential_name, ... }
PUT    /api/credentials/:id
DELETE /api/credentials/:id
GET    /api/credentials/:id/decrypt → { password }

DSC API:
─────────────────────────────────────
GET    /api/dsc?business_id=xxx
POST   /api/dsc              { business_id, holder_name, ... }
PUT    /api/dsc/:id
DELETE /api/dsc/:id
POST   /api/dsc/:id/upload-certificate (multipart)

NOTIFICATION API:
─────────────────────────────────────
GET    /api/notifications
PUT    /api/notifications/:id/read
PUT    /api/notifications/read-all
POST   /api/notifications    { user_id, title, message }
DELETE /api/notifications/:id`,
  },
  {
    id: "deployment",
    title: "19. Deployment & Environment",
    icon: Zap,
    content: `ENVIRONMENT VARIABLES
═══════════════════════════════════════

FRONTEND (.env):
─────────────────────────────────────
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGc...
VITE_API_BASE_URL=https://api.your-domain.com

BACKEND (.env):
─────────────────────────────────────
DATABASE_URL=postgresql://user:pass@host:5432/ca_docvault
JWT_SECRET=your-256-bit-secret
JWT_EXPIRY=24h
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=app-password
AWS_ACCESS_KEY_ID=AKIAxxxx
AWS_SECRET_ACCESS_KEY=xxxx
AWS_REGION=ap-south-1
S3_BUCKET_DOCUMENTS=ca-docvault-documents
S3_BUCKET_DSC=ca-docvault-dsc
ENCRYPTION_KEY=your-32-byte-encryption-key

DEPLOYMENT OPTIONS:
─────────────────────────────────────
OPTION A: Lovable Cloud (Current)
  → Frontend: Auto-deployed via Lovable
  → Backend: Supabase (managed PostgreSQL + Auth + Storage)
  → Edge Functions: Auto-deployed serverless

OPTION B: Self-Hosted
  → Frontend: Vercel / Netlify / AWS CloudFront
  → Backend: Node.js / Express on AWS EC2 / Railway
  → Database: AWS RDS PostgreSQL / Supabase
  → Storage: Amazon S3
  → Auth: Custom JWT / Passport.js

OPTION C: Full AWS
  → Frontend: S3 + CloudFront
  → Backend: AWS Lambda + API Gateway
  → Database: Amazon RDS PostgreSQL
  → Storage: Amazon S3
  → Auth: Amazon Cognito
  → Queue: Amazon SQS (for email jobs)

PRODUCTION CHECKLIST:
─────────────────────────────────────
□ Enable SSL/HTTPS on all endpoints
□ Set up database backups (daily)
□ Configure CORS properly
□ Enable rate limiting on auth endpoints
□ Set up error monitoring (Sentry)
□ Configure logging (CloudWatch / Datadog)
□ Set up health check endpoint
□ Enable database connection pooling
□ Configure CDN for static assets
□ Set up CI/CD pipeline
□ Run security audit
□ Load test critical endpoints`,
  },
];

const generateFullDocument = (): string => {
  const divider = "═".repeat(60);
  const now = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });

  let doc = `
${"═".repeat(60)}
  AuditBaZe — COMPLETE PROJECT DOCUMENTATION
  Corporate Compliance Management SaaS Platform
${"═".repeat(60)}

  Generated: ${now}
  Version: 1.0
  Platform: Lovable Cloud

${"─".repeat(60)}

`;

  sections.forEach((section) => {
    doc += `\n${divider}\n${section.title.toUpperCase()}\n${divider}\n\n${section.content}\n\n`;
  });

  doc += `
${divider}
END OF DOCUMENTATION
${divider}

This document covers the complete technical architecture,
database schema, security implementation, and business
workflows of the AuditBaZe platform.

For questions or updates, refer to the in-app
documentation at /docs or contact the development team.

© ${new Date().getFullYear()} AuditBaZe. All rights reserved.
`;

  return doc;
};

const ProjectDocumentation = () => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["overview"]));
  const navigate = useNavigate();

  const toggleSection = (id: string) => {
    const next = new Set(expandedSections);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedSections(next);
  };

  const expandAll = () => setExpandedSections(new Set(sections.map((s) => s.id)));
  const collapseAll = () => setExpandedSections(new Set());

  const handleDownload = () => {
    const content = generateFullDocument();
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CA-DocVault-Documentation-${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-[900px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Project Documentation
              </h1>
              <p className="text-xs text-muted-foreground">AuditBaZe — Complete Technical Reference</p>
            </div>
          </div>
          <Button onClick={handleDownload} className="rounded-xl gap-2">
            <Download className="w-4 h-4" />
            Download Full Document
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[900px] mx-auto px-6 py-8">
        {/* Stats Bar */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[
            { label: "Database Tables", value: "18" },
            { label: "Edge Functions", value: "6" },
            { label: "DB Functions", value: "14" },
            { label: "UI Components", value: "40+" },
          ].map((stat) => (
            <div key={stat.label} className="bg-card rounded-xl border border-border/60 p-4 text-center">
              <p className="text-2xl font-bold text-primary">{stat.value}</p>
              <p className="text-[11px] text-muted-foreground font-medium mt-1">{stat.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Controls */}
        <div className="flex gap-2 mb-6">
          <button onClick={expandAll} className="text-xs text-primary hover:underline font-medium">Expand All</button>
          <span className="text-xs text-muted-foreground">·</span>
          <button onClick={collapseAll} className="text-xs text-primary hover:underline font-medium">Collapse All</button>
        </div>

        {/* Sections */}
        <div className="space-y-3">
          {sections.map((section, idx) => {
            const isOpen = expandedSections.has(section.id);
            const Icon = section.icon;
            return (
              <motion.div
                key={section.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="bg-card rounded-xl border border-border/60 overflow-hidden"
              >
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-secondary/30 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-[14px] font-semibold text-foreground flex-1">{section.title}</span>
                  {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                </button>
                {isOpen && (
                  <div className="px-5 pb-5">
                    <pre className="text-[12px] leading-relaxed text-muted-foreground whitespace-pre-wrap font-mono bg-secondary/30 rounded-lg p-5 overflow-x-auto">
                      {section.content}
                    </pre>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Download Footer */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-10 bg-primary/5 rounded-xl border border-primary/20 p-6 text-center">
          <FileText className="w-10 h-10 text-primary mx-auto mb-3" />
          <h3 className="text-base font-bold text-foreground mb-1">Download Complete Documentation</h3>
          <p className="text-sm text-muted-foreground mb-4">Get the full technical reference as a text file for offline reading and team sharing.</p>
          <Button onClick={handleDownload} size="lg" className="rounded-xl gap-2">
            <Download className="w-5 h-5" />
            Download Documentation (.txt)
          </Button>
        </motion.div>
      </div>
    </div>
  );
};

export default ProjectDocumentation;
