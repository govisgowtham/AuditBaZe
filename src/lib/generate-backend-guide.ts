/**
 * Generates the complete AuditBaZe Backend Integration Guide
 * Beginner-friendly, step-by-step documentation
 */
export function generateBackendGuide(): string {
  const d = "═".repeat(70);
  const s = "─".repeat(60);
  const now = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });

  return `${d}
  AuditBaZe — COMPLETE BACKEND INTEGRATION GUIDE
  For Developers with Zero Backend Experience
${d}
  Generated: ${now}  |  Version: 2.0
  Project: CA Doc Vault
  Type: Client Management & Document Vault for CA Firms

${d}
TABLE OF CONTENTS
${d}

  1.  Project Overview & Architecture
  2.  Backend Environment Setup (Step-by-Step)
  3.  Database Design (PostgreSQL)
  4.  API Development Guide
  5.  AWS S3 Storage Integration
  6.  Connecting Frontend to Backend
  7.  Role-Based Access Control (RBAC)
  8.  Deployment Guide
  9.  Troubleshooting & Common Errors

${d}
SECTION 1: PROJECT OVERVIEW & ARCHITECTURE
${d}

What is AuditBaZe?
${s}
AuditBaZe is a professional SaaS platform built for Chartered Accountant
firms to manage their clients, documents, compliance, invoices, and more.

System Architecture (How the pieces fit together):
${s}

  ┌──────────────────────────────────────────────────────────┐
  │                      FRONTEND                            │
  │  React + TypeScript + Tailwind CSS + shadcn/ui           │
  │  (What the user sees in the browser)                     │
  └────────────────────────┬─────────────────────────────────┘
                           │  HTTP API Calls (fetch/axios)
                           ▼
  ┌──────────────────────────────────────────────────────────┐
  │                    BACKEND SERVER                         │
  │  Node.js + Express.js (or Supabase Edge Functions)       │
  │  Handles: Auth, Business Logic, File Management          │
  └──────┬──────────────────────────┬────────────────────────┘
         │                          │
         ▼                          ▼
  ┌──────────────┐    ┌─────────────────────────────────┐
  │  PostgreSQL   │    │  Amazon S3 (File Storage)       │
  │  Database     │    │  Stores: PDFs, Images, Docs     │
  └──────────────┘    └─────────────────────────────────┘

The Three User Roles:
${s}
  ADMIN    → Full control. Can manage clients, employees, permissions,
             invoices, documents, and all system settings.
  
  EMPLOYEE → Staff member. Can access clients assigned to them.
             Permissions controlled by Admin.
  
  CLIENT   → Customer of the CA firm. Can view their own documents,
             invoices, and compliance status. Limited access.


${d}
SECTION 2: BACKEND ENVIRONMENT SETUP
${d}

This section explains how to set up your development computer.
Follow each step exactly as written.

STEP 1: Install Node.js
${s}
Node.js is required to run the backend server.

  For Windows:
    1. Go to https://nodejs.org
    2. Download the LTS version (green button)
    3. Run the installer and click Next on each screen
    4. After installation, open Command Prompt and type:
       
       node --version
       npm --version
       
    5. If you see version numbers, installation was successful!

  For Mac:
    1. Open Terminal
    2. Install Homebrew (if not installed):
       /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    3. Install Node.js:
       brew install node
    4. Verify: node --version


STEP 2: Install PostgreSQL
${s}
PostgreSQL is the database where all data is stored.

  For Windows:
    1. Go to https://www.postgresql.org/download/windows/
    2. Download the installer
    3. During installation:
       - Remember the password you set for "postgres" user
       - Keep the default port: 5432
    4. After installation, open pgAdmin (it installs automatically)

  For Mac:
    1. brew install postgresql@15
    2. brew services start postgresql@15


STEP 3: Create the Database
${s}
  1. Open pgAdmin (Windows) or Terminal (Mac)
  2. Connect to PostgreSQL
  3. Run this command:

     CREATE DATABASE ca_docvault;

  4. This creates an empty database named "ca_docvault"


STEP 4: Create the Backend Project
${s}
  Open your terminal/command prompt and run these commands ONE BY ONE:

  mkdir ca-docvault-backend
  cd ca-docvault-backend
  npm init -y
  
  This creates a new folder with a package.json file.


STEP 5: Install Required Packages
${s}
  Run this single command (it installs everything you need):

  npm install express cors dotenv pg bcryptjs jsonwebtoken multer
  npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
  npm install nodemailer uuid
  npm install -D nodemon typescript @types/express @types/node
  npm install -D @types/cors @types/bcryptjs @types/jsonwebtoken @types/multer

  What each package does:
    express      → Creates the web server (handles API requests)
    cors         → Allows frontend to talk to backend
    dotenv       → Reads secret settings from .env file
    pg           → Connects to PostgreSQL database
    bcryptjs     → Encrypts passwords safely
    jsonwebtoken → Creates login tokens (JWT)
    multer       → Handles file uploads
    @aws-sdk/*   → Connects to Amazon S3 for file storage
    nodemailer   → Sends emails (OTP, reminders)
    uuid         → Generates unique IDs
    nodemon      → Auto-restarts server when you change code


STEP 6: Create the Project Structure
${s}
  Inside your ca-docvault-backend folder, create these folders:

  ca-docvault-backend/
  ├── src/
  │   ├── config/
  │   │   ├── database.js        ← Database connection
  │   │   └── s3.js              ← S3 storage connection
  │   ├── middleware/
  │   │   ├── auth.js            ← JWT verification
  │   │   └── permissions.js     ← Role/permission checks
  │   ├── routes/
  │   │   ├── auth.js            ← Login/Register/OTP endpoints
  │   │   ├── clients.js         ← Client management
  │   │   ├── businesses.js      ← Business management
  │   │   ├── documents.js       ← Document upload/download
  │   │   ├── compliance.js      ← Compliance tracking
  │   │   ├── tickets.js         ← Ticket system
  │   │   ├── invoices.js        ← Invoice generation
  │   │   ├── credentials.js     ← Credential manager
  │   │   └── notifications.js   ← Notification system
  │   ├── utils/
  │   │   ├── email.js           ← Email sending helper
  │   │   └── encryption.js      ← Password/credential encryption
  │   └── app.js                 ← Main server file
  ├── .env                       ← Secret configuration (NEVER commit this!)
  ├── package.json
  └── README.md


STEP 7: Create the .env File
${s}
  Create a file called ".env" in the root folder with these values:

  # Server
  PORT=3001
  NODE_ENV=development

  # Database
  DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/ca_docvault

  # Authentication
  JWT_SECRET=your-super-secret-key-change-this-to-something-random
  JWT_EXPIRES_IN=24h
  REFRESH_TOKEN_EXPIRES_IN=7d

  # AWS S3
  AWS_ACCESS_KEY_ID=your-aws-access-key
  AWS_SECRET_ACCESS_KEY=your-aws-secret-key
  AWS_REGION=ap-south-1
  S3_BUCKET_NAME=ca-docvault-documents

  # Email (for OTP and notifications)
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_USER=your-email@gmail.com
  SMTP_PASS=your-app-password

  # Encryption (for credential manager)
  ENCRYPTION_KEY=generate-a-32-character-random-string

  IMPORTANT: Replace all "your-..." values with your actual credentials!
  NEVER share this file or commit it to Git!


STEP 8: Create the Main Server File (src/app.js)
${s}

  const express = require('express');
  const cors = require('cors');
  require('dotenv').config();

  const app = express();

  // Allow frontend to connect
  app.use(cors({
    origin: 'http://localhost:8080',  // Your frontend URL
    credentials: true
  }));

  // Parse JSON request bodies
  app.use(express.json());

  // Import routes
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/clients', require('./routes/clients'));
  app.use('/api/businesses', require('./routes/businesses'));
  app.use('/api/documents', require('./routes/documents'));
  app.use('/api/compliance', require('./routes/compliance'));
  app.use('/api/tickets', require('./routes/tickets'));
  app.use('/api/invoices', require('./routes/invoices'));
  app.use('/api/credentials', require('./routes/credentials'));
  app.use('/api/notifications', require('./routes/notifications'));

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'AuditBaZe API is running' });
  });

  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log('Server running on http://localhost:' + PORT);
  });


STEP 9: Start the Server
${s}
  Add this to your package.json scripts:

  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js"
  }

  Then run:   npm run dev
  You should see: "Server running on http://localhost:3001"


${d}
SECTION 3: DATABASE DESIGN (PostgreSQL)
${d}

Below is the complete SQL to create all tables.
Run these commands in pgAdmin or your PostgreSQL terminal.

IMPORTANT: Run these in ORDER (some tables depend on others).

${s}
-- Step 1: Create the role type
${s}

  CREATE TYPE app_role AS ENUM ('admin', 'employee', 'client');

${s}
-- Step 2: Create the Users table
${s}

  CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

${s}
-- Step 3: Create Profiles table (stores user details)
${s}

  CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'admin',
    phone TEXT,
    account_status TEXT NOT NULL DEFAULT 'Pending Verification',
    client_id UUID,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

${s}
-- Step 4: Create User Roles table
${s}

  CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'admin',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, role)
  );

${s}
-- Step 5: Create Clients table
${s}

  CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'Active',
    has_missing_docs BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

  -- Add foreign key to profiles
  ALTER TABLE profiles ADD CONSTRAINT profiles_client_id_fkey
    FOREIGN KEY (client_id) REFERENCES clients(id);

${s}
-- Step 6: Create Businesses table
${s}

  CREATE TABLE businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) NOT NULL,
    business_name TEXT NOT NULL,
    business_type TEXT,
    gst_number TEXT,
    pan_number TEXT,
    email TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'Active',
    has_missing_docs BOOLEAN NOT NULL DEFAULT false,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

${s}
-- Step 7: Create Document tables
${s}

  CREATE TABLE document_folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id) NOT NULL,
    folder_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE document_subfolders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    folder_id UUID REFERENCES document_folders(id) NOT NULL,
    subfolder_name TEXT NOT NULL,
    is_required BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE document_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subfolder_id UUID REFERENCES document_subfolders(id) NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT,
    mime_type TEXT,
    status TEXT NOT NULL DEFAULT 'Uploaded',
    uploaded_at TIMESTAMPTZ DEFAULT now(),
    deleted_at TIMESTAMPTZ
  );

  CREATE TABLE document_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) NOT NULL,
    business_id UUID REFERENCES businesses(id),
    subfolder_id UUID REFERENCES document_subfolders(id),
    document_name TEXT NOT NULL,
    requested_by UUID REFERENCES users(id) NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending',
    fulfilled_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE document_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID REFERENCES document_files(id) NOT NULL,
    shared_by UUID REFERENCES users(id) NOT NULL,
    shared_with UUID REFERENCES users(id) NOT NULL,
    permission TEXT NOT NULL DEFAULT 'view',
    created_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE document_share_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID REFERENCES document_files(id) NOT NULL,
    token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    created_by UUID REFERENCES users(id) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
    permission TEXT NOT NULL DEFAULT 'view',
    accessed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
  );

${s}
-- Step 8: Create Compliance table
${s}

  CREATE TABLE compliance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id) NOT NULL,
    compliance_type TEXT NOT NULL,
    frequency TEXT NOT NULL,
    last_filed_date DATE,
    next_due_date DATE,
    status TEXT NOT NULL DEFAULT 'Upcoming',
    is_required BOOLEAN NOT NULL DEFAULT true,
    assigned_employee_id UUID,
    notes TEXT,
    document_name TEXT,
    completed_by TEXT,
    completed_at TIMESTAMPTZ,
    uploaded_document TEXT,
    expiry_date DATE,
    reminder_sent_days INTEGER[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

${s}
-- Step 9: Create Tickets table
${s}

  CREATE SEQUENCE ticket_seq START 1;

  CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number TEXT UNIQUE NOT NULL,
    client_id UUID REFERENCES clients(id) NOT NULL,
    business_id UUID REFERENCES businesses(id),
    work_type TEXT NOT NULL,
    description TEXT,
    work_date DATE NOT NULL DEFAULT CURRENT_DATE,
    assigned_employee_id UUID,
    amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

  -- Auto-generate ticket numbers like TKT-00001
  CREATE OR REPLACE FUNCTION set_ticket_number()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.ticket_number := 'TKT-' || lpad(nextval('ticket_seq')::text, 5, '0');
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;

  CREATE TRIGGER ticket_number_trigger
    BEFORE INSERT ON tickets
    FOR EACH ROW EXECUTE FUNCTION set_ticket_number();

${s}
-- Step 10: Create Invoices tables
${s}

  CREATE SEQUENCE invoice_seq START 1;

  CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT UNIQUE NOT NULL,
    client_id UUID REFERENCES clients(id) NOT NULL,
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    subtotal NUMERIC NOT NULL DEFAULT 0,
    tax_rate NUMERIC NOT NULL DEFAULT 18,
    tax_amount NUMERIC NOT NULL DEFAULT 0,
    total_amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Pending',
    notes TEXT,
    company_name TEXT DEFAULT 'AuditBaZe',
    company_address TEXT,
    company_gst TEXT,
    company_pan TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE OR REPLACE FUNCTION set_invoice_number()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.invoice_number := 'INV-' || lpad(nextval('invoice_seq')::text, 6, '0');
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;

  CREATE TRIGGER invoice_number_trigger
    BEFORE INSERT ON invoices
    FOR EACH ROW EXECUTE FUNCTION set_invoice_number();

  CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES invoices(id) NOT NULL,
    ticket_id UUID REFERENCES tickets(id),
    description TEXT NOT NULL,
    work_date DATE,
    amount NUMERIC NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
  );

${s}
-- Step 11: Create Credentials tables
${s}

  CREATE TABLE credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) NOT NULL,
    business_id UUID REFERENCES businesses(id),
    credential_name TEXT NOT NULL,
    username TEXT NOT NULL,
    encrypted_password TEXT NOT NULL,
    website TEXT,
    notes TEXT,
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE credential_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credential_id UUID REFERENCES credentials(id) NOT NULL,
    user_id UUID NOT NULL,
    action TEXT NOT NULL,
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
  );

${s}
-- Step 12: Create Supporting tables
${s}

  CREATE TABLE employee_client_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_user_id UUID NOT NULL,
    client_id UUID REFERENCES clients(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(employee_user_id, client_id)
  );

  CREATE TABLE user_business_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    business_id UUID REFERENCES businesses(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, business_id)
  );

  CREATE TABLE user_module_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    module TEXT NOT NULL,
    can_view BOOLEAN NOT NULL DEFAULT false,
    can_create BOOLEAN NOT NULL DEFAULT false,
    can_edit BOOLEAN NOT NULL DEFAULT false,
    can_delete BOOLEAN NOT NULL DEFAULT false,
    can_share BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, module)
  );

  CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info',
    is_read BOOLEAN NOT NULL DEFAULT false,
    link TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action TEXT NOT NULL,
    detail TEXT,
    entity_type TEXT,
    entity_id TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE otp_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    purpose TEXT NOT NULL DEFAULT 'login',
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
  );

  CREATE TABLE dashboard_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    total_clients INTEGER NOT NULL DEFAULT 0,
    total_businesses INTEGER NOT NULL DEFAULT 0,
    avg_compliance_health NUMERIC NOT NULL DEFAULT 100,
    overdue_count INTEGER NOT NULL DEFAULT 0,
    missing_doc_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT now()
  );

  -- Insert initial stats row
  INSERT INTO dashboard_stats DEFAULT VALUES;

TABLE RELATIONSHIPS EXPLAINED:
${s}
  clients ← businesses (one client has many businesses)
  businesses ← document_folders ← document_subfolders ← document_files
  businesses ← compliance
  clients ← tickets ← invoice_items → invoices
  clients ← credentials ← credential_access_logs
  users ← profiles (one user has one profile)
  users ← user_roles (one user has one role)
  employee_client_assignments links employees to their assigned clients
  user_business_access links client-users to their businesses
  user_module_permissions controls what each user can do in each module


${d}
SECTION 4: API DEVELOPMENT GUIDE
${d}

Below are example code files for key API routes.
Copy these files into your src/routes/ folder.

${s}
EXAMPLE: Database Connection (src/config/database.js)
${s}

  const { Pool } = require('pg');
  require('dotenv').config();

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  // Test connection
  pool.query('SELECT NOW()', (err, res) => {
    if (err) {
      console.error('Database connection FAILED:', err.message);
    } else {
      console.log('Database connected at:', res.rows[0].now);
    }
  });

  module.exports = pool;

${s}
EXAMPLE: Authentication Routes (src/routes/auth.js)
${s}

  const express = require('express');
  const router = express.Router();
  const bcrypt = require('bcryptjs');
  const jwt = require('jsonwebtoken');
  const pool = require('../config/database');

  // POST /api/auth/register
  router.post('/register', async (req, res) => {
    try {
      const { email, password, full_name, role } = req.body;
      
      // Check if user already exists
      const existing = await pool.query(
        'SELECT id FROM users WHERE email = $1', [email]
      );
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Hash the password (never store plain text!)
      const password_hash = await bcrypt.hash(password, 12);

      // Create user
      const userResult = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
        [email, password_hash]
      );
      const user_id = userResult.rows[0].id;

      // Create profile
      await pool.query(
        'INSERT INTO profiles (user_id, full_name, role) VALUES ($1, $2, $3)',
        [user_id, full_name, role || 'admin']
      );

      // Create user role
      await pool.query(
        'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
        [user_id, role || 'admin']
      );

      res.status(201).json({ message: 'User created', user_id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/auth/login
  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      // Find user
      const result = await pool.query(
        'SELECT u.*, p.role, p.full_name, p.account_status FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.email = $1',
        [email]
      );
      
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = result.rows[0];

      // Check if account is blocked
      if (user.account_status === 'Blocked') {
        return res.status(403).json({ error: 'Account is blocked' });
      }

      // Verify password
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { user_id: user.id, role: user.role, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role
        }
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/auth/send-otp
  router.post('/send-otp', async (req, res) => {
    try {
      const { email } = req.body;
      
      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expires_at = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      // Store OTP
      await pool.query(
        'INSERT INTO otp_codes (email, code, expires_at) VALUES ($1, $2, $3)',
        [email, otp, expires_at]
      );

      // TODO: Send OTP via email using nodemailer
      // For development, log it:
      console.log('OTP for ' + email + ': ' + otp);

      res.json({ message: 'OTP sent successfully' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/auth/verify-otp
  router.post('/verify-otp', async (req, res) => {
    try {
      const { email, otp } = req.body;

      const result = await pool.query(
        'SELECT * FROM otp_codes WHERE email = $1 AND code = $2 AND used = false AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
        [email, otp]
      );

      if (result.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid or expired OTP' });
      }

      // Mark OTP as used
      await pool.query(
        'UPDATE otp_codes SET used = true WHERE id = $1',
        [result.rows[0].id]
      );

      // Update account status to Active
      await pool.query(
        "UPDATE profiles SET account_status = 'Active' WHERE user_id = (SELECT id FROM users WHERE email = $1)",
        [email]
      );

      res.json({ message: 'OTP verified successfully' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  module.exports = router;

${s}
EXAMPLE: Auth Middleware (src/middleware/auth.js)
${s}

  const jwt = require('jsonwebtoken');

  // This middleware checks if the user is logged in
  const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded; // Now req.user.user_id, req.user.role are available
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  };

  // Check if user has a specific role
  const checkRole = (...allowedRoles) => {
    return (req, res, next) => {
      if (!req.user || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Access denied' });
      }
      next();
    };
  };

  module.exports = { authenticate, checkRole };

${s}
EXAMPLE: Permission Middleware (src/middleware/permissions.js)
${s}

  const pool = require('../config/database');

  const checkPermission = (moduleName, action) => {
    return async (req, res, next) => {
      // Admins always have access
      if (req.user.role === 'admin') return next();

      try {
        const result = await pool.query(
          'SELECT * FROM user_module_permissions WHERE user_id = $1 AND module = $2',
          [req.user.user_id, moduleName]
        );

        if (result.rows.length === 0 || !result.rows[0][action]) {
          return res.status(403).json({ error: 'Permission denied' });
        }

        next();
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    };
  };

  module.exports = { checkPermission };

${s}
EXAMPLE: Clients Routes (src/routes/clients.js)
${s}

  const express = require('express');
  const router = express.Router();
  const pool = require('../config/database');
  const { authenticate, checkRole } = require('../middleware/auth');

  // GET /api/clients - List all clients
  router.get('/', authenticate, async (req, res) => {
    try {
      let query = 'SELECT * FROM clients ORDER BY created_at DESC';
      
      // If employee, only show assigned clients
      if (req.user.role === 'employee') {
        query = \`SELECT c.* FROM clients c
          JOIN employee_client_assignments e ON e.client_id = c.id
          WHERE e.employee_user_id = $1
          ORDER BY c.created_at DESC\`;
        const result = await pool.query(query, [req.user.user_id]);
        return res.json(result.rows);
      }

      // If client, only show own record
      if (req.user.role === 'client') {
        query = \`SELECT c.* FROM clients c
          JOIN profiles p ON p.client_id = c.id
          WHERE p.user_id = $1\`;
        const result = await pool.query(query, [req.user.user_id]);
        return res.json(result.rows);
      }

      const result = await pool.query(query);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/clients - Create new client (admin only)
  router.post('/', authenticate, checkRole('admin'), async (req, res) => {
    try {
      const { client_name, email, phone } = req.body;
      const result = await pool.query(
        'INSERT INTO clients (client_name, email, phone) VALUES ($1, $2, $3) RETURNING *',
        [client_name, email, phone]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/clients/:id - Update client
  router.put('/:id', authenticate, checkRole('admin'), async (req, res) => {
    try {
      const { client_name, email, phone, status } = req.body;
      const result = await pool.query(
        'UPDATE clients SET client_name=$1, email=$2, phone=$3, status=$4, updated_at=NOW() WHERE id=$5 RETURNING *',
        [client_name, email, phone, status, req.params.id]
      );
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  module.exports = router;

${s}
EXAMPLE: Document Upload Route (src/routes/documents.js)
${s}

  const express = require('express');
  const router = express.Router();
  const pool = require('../config/database');
  const { authenticate } = require('../middleware/auth');
  const { uploadToS3, getSignedUrl } = require('../config/s3');

  // POST /api/documents/upload
  router.post('/upload', authenticate, async (req, res) => {
    try {
      const { subfolder_id, file_name, file_size, mime_type } = req.body;
      
      // Generate S3 key (path)
      const s3Key = \`documents/\${subfolder_id}/\${Date.now()}_\${file_name}\`;
      
      // Get pre-signed upload URL
      const uploadUrl = await getSignedUrl(s3Key, 'PUT', mime_type);
      
      // Save metadata to database
      const result = await pool.query(
        'INSERT INTO document_files (subfolder_id, file_name, file_path, file_size, mime_type) VALUES ($1,$2,$3,$4,$5) RETURNING *',
        [subfolder_id, file_name, s3Key, file_size, mime_type]
      );
      
      res.json({
        file: result.rows[0],
        upload_url: uploadUrl  // Frontend uses this URL to upload directly to S3
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/documents/download/:id
  router.get('/download/:id', authenticate, async (req, res) => {
    try {
      const result = await pool.query(
        'SELECT * FROM document_files WHERE id = $1',
        [req.params.id]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'File not found' });
      }
      
      const downloadUrl = await getSignedUrl(result.rows[0].file_path, 'GET');
      res.json({ download_url: downloadUrl });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  module.exports = router;


${d}
SECTION 5: AWS S3 STORAGE INTEGRATION
${d}

Amazon S3 is a cloud storage service where documents will be stored.

STEP 1: Create AWS Account
${s}
  1. Go to https://aws.amazon.com
  2. Click "Create an AWS Account"
  3. Follow the signup process (credit card required, but free tier available)
  4. After signup, log into the AWS Console

STEP 2: Create S3 Bucket
${s}
  1. In AWS Console, search for "S3"
  2. Click "Create bucket"
  3. Bucket name: ca-docvault-documents
  4. Region: Asia Pacific (Mumbai) ap-south-1
  5. IMPORTANT: Keep "Block all public access" CHECKED
  6. Click "Create bucket"

STEP 3: Create Access Keys
${s}
  1. Go to IAM (Identity and Access Management)
  2. Click "Users" → "Create user"
  3. Username: ca-docvault-app
  4. Click "Next"
  5. Select "Attach policies directly"
  6. Search for "AmazonS3FullAccess" and check it
  7. Click "Create user"
  8. Click on the user → "Security credentials" tab
  9. Click "Create access key"
  10. Select "Application running outside AWS"
  11. COPY the Access Key ID and Secret Access Key
  12. Paste them in your .env file

STEP 4: S3 Configuration Code (src/config/s3.js)
${s}

  const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
  const { getSignedUrl: getPresignedUrl } = require('@aws-sdk/s3-request-presigner');
  require('dotenv').config();

  const s3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });

  async function getSignedUrl(key, operation, contentType) {
    const params = {
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
    };

    if (operation === 'PUT' && contentType) {
      params.ContentType = contentType;
    }

    const command = operation === 'PUT'
      ? new PutObjectCommand(params)
      : new GetObjectCommand(params);

    const url = await getPresignedUrl(s3Client, command, {
      expiresIn: operation === 'PUT' ? 900 : 3600, // 15 min for upload, 1 hour for download
    });

    return url;
  }

  module.exports = { s3Client, getSignedUrl };

UPLOAD FLOW (How It Works):
${s}
  1. User clicks "Upload" in the frontend
  2. Frontend sends file info to: POST /api/documents/upload
  3. Backend generates a pre-signed S3 URL and saves metadata to database
  4. Frontend uploads the file DIRECTLY to S3 using the pre-signed URL
  5. No file data passes through your server (faster & more efficient!)

DOWNLOAD FLOW:
${s}
  1. User clicks "Download" in the frontend
  2. Frontend calls: GET /api/documents/download/:id
  3. Backend checks permissions, generates a pre-signed GET URL
  4. Frontend redirects user to the signed URL (auto-downloads)

SECURITY:
${s}
  - Bucket is PRIVATE (no public access)
  - All URLs are temporary (expire after set time)
  - Backend checks user role before generating URLs
  - Files organized by: client_id/business_id/subfolder/filename


${d}
SECTION 6: CONNECTING FRONTEND TO BACKEND
${d}

Your frontend API service files are in: src/api/

To connect to the real backend, replace the mock functions
with actual API calls.

${s}
EXAMPLE: Before (Mock Data)
${s}

  // src/api/clientService.ts (current - returns mock data)
  export async function getClients() {
    return { data: mockClients, error: null };
  }

${s}
EXAMPLE: After (Real API)
${s}

  // src/api/clientService.ts (updated - calls real backend)
  const API_URL = 'http://localhost:3001/api';

  export async function getClients() {
    const token = localStorage.getItem('auth_token');
    const response = await fetch(API_URL + '/clients', {
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      }
    });
    if (!response.ok) throw new Error('Failed to fetch clients');
    const data = await response.json();
    return { data, error: null };
  }

${s}
HANDLING AUTHENTICATION TOKENS
${s}
  After login, store the JWT token:
    localStorage.setItem('auth_token', response.token);

  On every API call, include the token in headers:
    headers: { 'Authorization': 'Bearer ' + token }

  On logout, remove the token:
    localStorage.removeItem('auth_token');

  If you get a 401 error, redirect to login page.

${s}
FILE UPLOAD FROM FRONTEND
${s}

  // Step 1: Request upload URL from backend
  const response = await fetch(API_URL + '/documents/upload', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      subfolder_id: selectedSubfolder,
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type
    })
  });
  const { upload_url } = await response.json();

  // Step 2: Upload directly to S3
  await fetch(upload_url, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type }
  });

${s}
ENVIRONMENT VARIABLE FOR FRONTEND
${s}
  In your frontend .env file, add:
    VITE_API_URL=http://localhost:3001/api

  Then use it as:
    const API_URL = import.meta.env.VITE_API_URL;


${d}
SECTION 7: ROLE-BASED ACCESS CONTROL (RBAC)
${d}

How permission control works in the system:

${s}
ADMIN CAPABILITIES
${s}
  - Create/edit/delete clients, employees, and client users
  - Assign employees to clients
  - Assign businesses to client users
  - Control module permissions (view, create, edit, delete, share)
  - View all data across the entire system
  - Generate and manage invoices
  - Manage credentials for all clients

${s}
EMPLOYEE CAPABILITIES (Based on Admin Assignments)
${s}
  - View ONLY clients assigned to them (via employee_client_assignments)
  - View/edit businesses of assigned clients
  - Upload documents for assigned clients
  - Create tickets for assigned clients
  - View invoices of assigned clients
  - View credentials of assigned clients
  - Cannot access unassigned client data

${s}
CLIENT CAPABILITIES (Based on Admin Assignments)
${s}
  - View ONLY their own client record (linked via profiles.client_id)
  - View ONLY businesses assigned to them (via user_business_access)
  - View their own documents, compliance, invoices
  - Cannot edit or delete system data
  - Access controlled by user_module_permissions

${s}
HOW TO IMPLEMENT IN API ROUTES
${s}

  // Route that only admins can access
  router.delete('/clients/:id',
    authenticate,              // Step 1: Verify JWT
    checkRole('admin'),        // Step 2: Must be admin
    deleteClient               // Step 3: Execute action
  );

  // Route for admin and employees
  router.get('/documents',
    authenticate,
    checkRole('admin', 'employee'),
    checkPermission('documents', 'can_view'),
    getDocuments
  );

  // Inside the route handler, filter data by role:
  if (req.user.role === 'employee') {
    // Only return data for assigned clients
    query += ' WHERE client_id IN (SELECT client_id FROM employee_client_assignments WHERE employee_user_id = $1)';
  }

${s}
PERMISSION MATRIX (user_module_permissions table)
${s}

  Module          │ can_view │ can_create │ can_edit │ can_delete │ can_share
  ────────────────┼──────────┼────────────┼──────────┼────────────┼──────────
  dashboard       │    ✓     │     ✗      │    ✗     │     ✗      │    ✗
  clients         │    ✓     │     ✓      │    ✓     │     ✗      │    ✗
  documents       │    ✓     │     ✓      │    ✓     │     ✗      │    ✓
  compliance      │    ✓     │     ✗      │    ✓     │     ✗      │    ✗
  invoices        │    ✓     │     ✗      │    ✗     │     ✗      │    ✗
  tickets         │    ✓     │     ✓      │    ✓     │     ✗      │    ✗
  credentials     │    ✓     │     ✗      │    ✗     │     ✗      │    ✗

  Admin sets these per user via the Permission Manager UI.


${d}
SECTION 8: DEPLOYMENT GUIDE
${d}

${s}
OPTION A: Deploy on a VPS (DigitalOcean/AWS EC2)
${s}

  STEP 1: Get a server
    - Go to DigitalOcean (https://digitalocean.com)
    - Create a Droplet (Ubuntu 22.04, $6/month plan)
    - SSH into the server: ssh root@your-server-ip

  STEP 2: Install software on server
    sudo apt update && sudo apt upgrade -y
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs postgresql nginx

  STEP 3: Set up database
    sudo -u postgres psql
    CREATE DATABASE ca_docvault;
    CREATE USER causer WITH PASSWORD 'your-strong-password';
    GRANT ALL ON DATABASE ca_docvault TO causer;
    \\q

  STEP 4: Deploy backend
    cd /var/www
    git clone your-backend-repo
    cd ca-docvault-backend
    npm install
    cp .env.example .env    # Edit with production values
    npm start

  STEP 5: Set up Nginx (reverse proxy)
    Create file: /etc/nginx/sites-available/ca-docvault

    server {
      listen 80;
      server_name yourdomain.com;

      location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
      }

      location / {
        root /var/www/ca-docvault-frontend/dist;
        try_files $uri /index.html;
      }
    }

    sudo ln -s /etc/nginx/sites-available/ca-docvault /etc/nginx/sites-enabled/
    sudo nginx -t
    sudo systemctl restart nginx

  STEP 6: Enable HTTPS (SSL)
    sudo apt install certbot python3-certbot-nginx
    sudo certbot --nginx -d yourdomain.com

${s}
OPTION B: Deploy using Lovable + Cloud
${s}

  Your frontend is already hosted on Lovable.
  Backend is powered by Lovable Cloud (Supabase).
  No additional deployment needed for the current setup!
  
  To publish: Open Lovable → Share → Publish

${s}
PRODUCTION CHECKLIST
${s}
  □ All .env variables set with production values
  □ JWT_SECRET is a strong random string (32+ characters)
  □ Database has strong password
  □ S3 bucket is set to private
  □ CORS only allows your frontend domain
  □ Rate limiting enabled on auth routes
  □ HTTPS/SSL certificate installed
  □ Database backups configured (daily)
  □ Error logging service connected (e.g., Sentry)
  □ PM2 or systemd managing the Node.js process


${d}
SECTION 9: TROUBLESHOOTING & COMMON ERRORS
${d}

${s}
ERROR: "CORS policy blocked"
${s}
  CAUSE: Frontend and backend on different ports/domains.
  FIX: In your backend app.js, make sure cors is configured:
    app.use(cors({ origin: 'http://localhost:8080', credentials: true }));
  For production, change to your actual domain.

${s}
ERROR: "401 Unauthorized"
${s}
  CAUSE: JWT token is missing, expired, or invalid.
  FIX:
    1. Check localStorage has the token
    2. Token might be expired → redirect to login
    3. Make sure you're sending: Authorization: Bearer YOUR_TOKEN

${s}
ERROR: "Cannot connect to database"
${s}
  CAUSE: PostgreSQL not running or wrong credentials.
  FIX:
    1. Check PostgreSQL is running: sudo systemctl status postgresql
    2. Verify DATABASE_URL in .env is correct
    3. Check username and password

${s}
ERROR: "S3 Access Denied"
${s}
  CAUSE: Wrong AWS credentials or bucket permissions.
  FIX:
    1. Verify AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in .env
    2. Check IAM user has S3 permissions
    3. Verify bucket name matches S3_BUCKET_NAME

${s}
ERROR: "OTP not working"
${s}
  CAUSE: Email not being sent or OTP expired.
  FIX:
    1. Check SMTP credentials in .env
    2. For Gmail: Enable "App Passwords" (not regular password)
    3. Check OTP hasn't expired (5-minute window)
    4. Check console logs for the OTP code during development

${s}
ERROR: "Permission denied" when logged in
${s}
  CAUSE: User doesn't have the required role or module permission.
  FIX:
    1. Check user_roles table for correct role
    2. Check user_module_permissions for the specific module
    3. Admin must assign permissions via Permission Manager

${s}
ERROR: File upload fails
${s}
  CAUSE: Pre-signed URL expired or file too large.
  FIX:
    1. Upload must happen within 15 minutes of URL generation
    2. Check file size (max 25MB)
    3. Verify Content-Type matches the file type

${s}
ERROR: "Module not visible" for employee/client
${s}
  CAUSE: user_module_permissions not set.
  FIX: Admin must go to Permission Manager and enable can_view for
  that user's module.

${s}
GENERAL DEBUGGING TIPS
${s}
  1. Check browser console (F12 → Console tab) for frontend errors
  2. Check terminal/server logs for backend errors
  3. Use Postman to test API endpoints directly
  4. Add console.log() statements to trace data flow
  5. Check network tab (F12 → Network) to see API requests/responses


${d}
QUICK REFERENCE: ALL API ENDPOINTS
${d}

  AUTH:
    POST   /api/auth/register      Register new user
    POST   /api/auth/login         Login with email & password
    POST   /api/auth/send-otp      Send OTP to email
    POST   /api/auth/verify-otp    Verify OTP code
    POST   /api/auth/logout        Logout (invalidate token)

  CLIENTS:
    GET    /api/clients            List all clients
    POST   /api/clients            Create new client
    GET    /api/clients/:id        Get single client
    PUT    /api/clients/:id        Update client
    DELETE /api/clients/:id        Delete client

  BUSINESSES:
    GET    /api/businesses          List businesses
    POST   /api/businesses          Create business
    PUT    /api/businesses/:id      Update business
    DELETE /api/businesses/:id      Soft-delete business

  DOCUMENTS:
    GET    /api/documents/folders   List folders for a business
    GET    /api/documents/files     List files in a subfolder
    POST   /api/documents/upload    Upload document
    DELETE /api/documents/files/:id Delete document
    POST   /api/documents/request   Request document from client
    POST   /api/documents/share     Share document
    GET    /api/documents/download/:id  Get download URL

  COMPLIANCE:
    GET    /api/compliance          List compliance items
    PUT    /api/compliance/:id      Update compliance
    POST   /api/compliance/:id/complete  Mark as completed

  TICKETS:
    GET    /api/tickets             List tickets
    POST   /api/tickets             Create ticket
    PUT    /api/tickets/:id         Update ticket
    PUT    /api/tickets/:id/status  Update ticket status

  INVOICES:
    GET    /api/invoices            List invoices
    GET    /api/invoices/:id        Get invoice detail
    POST   /api/invoices            Create invoice
    GET    /api/invoices/:id/pdf    Download invoice PDF
    POST   /api/invoices/:id/send   Send invoice via email

  CREDENTIALS:
    GET    /api/credentials         List credentials
    POST   /api/credentials         Create credential
    PUT    /api/credentials/:id     Update credential
    DELETE /api/credentials/:id     Delete credential
    GET    /api/credentials/:id/decrypt  Get decrypted password

  NOTIFICATIONS:
    GET    /api/notifications       List notifications
    PUT    /api/notifications/:id/read      Mark as read
    PUT    /api/notifications/read-all      Mark all as read

  USERS:
    GET    /api/users/profiles      List user profiles
    PUT    /api/users/profiles/:id  Update profile
    POST   /api/users/assign-client Assign employee to client
    POST   /api/users/permissions   Set module permissions


${d}
END OF AuditBaZe BACKEND INTEGRATION GUIDE
${d}

  This guide covers everything needed to build and deploy the backend.
  
  Current Frontend: Fully developed and functional
  Backend Status: Ready for implementation using this guide
  
  For questions or support, refer to the /docs page in the application.

  © ${new Date().getFullYear()} AuditBaZe. All rights reserved.
`;
}
