/**
 * Client Management API Service
 * Replace mock implementations with real API calls during backend integration.
 */

export interface ClientPayload {
  client_name: string;
  email: string;
  phone: string;
}

export interface BusinessPayload {
  client_id: string;
  business_name: string;
  business_type?: string;
  gst_number?: string;
  pan_number?: string;
  phone?: string;
  email?: string;
}

// GET /api/clients
export async function getClients(): Promise<any[]> {
  // TODO: Replace with real API call
  return [];
}

// GET /api/clients/:id
export async function getClientById(id: string): Promise<any> {
  return { id, client_name: "Sample Client", email: "client@example.com", phone: "9876543210", status: "Active" };
}

// POST /api/clients
export async function createClient(data: ClientPayload): Promise<any> {
  return { id: "new-uuid", ...data, status: "Active", created_at: new Date().toISOString() };
}

// PUT /api/clients/:id
export async function updateClient(id: string, data: Partial<ClientPayload>): Promise<any> {
  return { id, ...data };
}

// DELETE /api/clients/:id
export async function deleteClient(id: string): Promise<{ success: boolean }> {
  return { success: true };
}

// GET /api/clients/:id/businesses
export async function getClientBusinesses(clientId: string): Promise<any[]> {
  return [];
}

// POST /api/businesses
export async function createBusiness(data: BusinessPayload): Promise<any> {
  return { id: "new-uuid", ...data, status: "Active", created_at: new Date().toISOString() };
}

// PUT /api/businesses/:id
export async function updateBusiness(id: string, data: Partial<BusinessPayload>): Promise<any> {
  return { id, ...data };
}

// DELETE /api/businesses/:id (soft delete)
export async function archiveBusiness(id: string): Promise<{ success: boolean }> {
  return { success: true };
}
