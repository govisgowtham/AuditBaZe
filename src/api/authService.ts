/**
 * Authentication API Service
 * Replace mock implementations with real API calls during backend integration.
 */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: {
    id: string;
    email: string;
    full_name: string;
    role: "admin" | "employee" | "client";
  };
}

export interface OTPVerifyRequest {
  email: string;
  otp: string;
}

export interface OTPVerifyResponse {
  success: boolean;
  session_token: string;
}

// POST /api/auth/login
export async function login(data: LoginRequest): Promise<LoginResponse> {
  // TODO: Replace with real API call
  // const response = await fetch('/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
  return {
    success: true,
    token: "mock-jwt-token",
    user: { id: "usr_001", email: data.email, full_name: "Admin User", role: "admin" },
  };
}

// POST /api/auth/send-otp
export async function sendOTP(email: string): Promise<{ success: boolean }> {
  // TODO: Replace with real API call
  return { success: true };
}

// POST /api/auth/verify-otp
export async function verifyOTP(data: OTPVerifyRequest): Promise<OTPVerifyResponse> {
  // TODO: Replace with real API call
  return { success: true, session_token: "mock-session-token" };
}

// POST /api/auth/logout
export async function logout(): Promise<{ success: boolean }> {
  // TODO: Replace with real API call
  return { success: true };
}

// POST /api/auth/forgot-password
export async function forgotPassword(email: string): Promise<{ success: boolean }> {
  return { success: true };
}

// POST /api/auth/reset-password
export async function resetPassword(token: string, password: string): Promise<{ success: boolean }> {
  return { success: true };
}
