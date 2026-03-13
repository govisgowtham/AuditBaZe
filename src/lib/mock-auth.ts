// Mock authentication system for AuditBaZe
export type UserRole = "admin" | "employee" | "client";

export interface MockUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  status: "active" | "inactive" | "locked";
  avatar?: string;
  createdAt: string;
}

export const MOCK_USERS: MockUser[] = [
  { id: "1", name: "Gautam Arora", email: "admin@cadocvault.com", role: "admin", status: "active", createdAt: "2024-01-15" },
  { id: "2", name: "Priya Sharma", email: "employee@cadocvault.com", role: "employee", department: "Tax Filing", status: "active", createdAt: "2024-02-10" },
  { id: "3", name: "Acme Corporation", email: "client@cadocvault.com", role: "client", status: "active", createdAt: "2024-03-01" },
  { id: "4", name: "Locked User", email: "locked@cadocvault.com", role: "employee", status: "locked", createdAt: "2024-01-20" },
  { id: "5", name: "Inactive User", email: "inactive@cadocvault.com", role: "client", status: "inactive", createdAt: "2024-02-05" },
];

// Default password for all mock users
const MOCK_PASSWORD = "Admin@123";

export type AuthError = "invalid_credentials" | "inactive_account" | "locked_account" | "system_error";

export interface AuthResult {
  success: boolean;
  error?: AuthError;
  user?: MockUser;
}

export function authenticateUser(email: string, password: string): AuthResult {
  const user = MOCK_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());

  if (!user || password !== MOCK_PASSWORD) {
    return { success: false, error: "invalid_credentials" };
  }

  if (user.status === "inactive") {
    return { success: false, error: "inactive_account" };
  }

  if (user.status === "locked") {
    return { success: false, error: "locked_account" };
  }

  return { success: true, user };
}

export function getAuthErrorMessage(error: AuthError): string {
  switch (error) {
    case "invalid_credentials":
      return "Invalid email or password. Please check your credentials and try again.";
    case "inactive_account":
      return "Your account has been deactivated. Please contact your administrator.";
    case "locked_account":
      return "Your account has been locked due to multiple failed login attempts. Please contact support.";
    case "system_error":
      return "An unexpected error occurred. Please try again later.";
  }
}

export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "employee":
      return "/employee";
    case "client":
      return "/client";
  }
}

// Password validation
export interface PasswordValidation {
  minLength: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  special: boolean;
  isValid: boolean;
}

export function validatePassword(password: string): PasswordValidation {
  const result = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    isValid: false,
  };
  result.isValid = result.minLength && result.uppercase && result.lowercase && result.number && result.special;
  return result;
}
