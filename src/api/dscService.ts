/**
 * DSC Management API Service
 * Replace mock implementations with real API calls during backend integration.
 */

export interface DSCPayload {
  business_id: string;
  holder_name: string;
  certificate_type: string;
  issue_date: string;
  expiry_date: string;
  certificate_file?: File;
}

// GET /api/dsc?business_id=xxx
export async function getDSCRecords(businessId: string): Promise<any[]> {
  return [];
}

// POST /api/dsc
export async function createDSC(data: DSCPayload): Promise<any> {
  return { id: "dsc-uuid", ...data, status: "Active", created_at: new Date().toISOString() };
}

// PUT /api/dsc/:id
export async function updateDSC(id: string, data: Partial<DSCPayload>): Promise<any> {
  return { id, ...data };
}

// DELETE /api/dsc/:id
export async function deleteDSC(id: string): Promise<{ success: boolean }> {
  return { success: true };
}

// POST /api/dsc/:id/upload-certificate
export async function uploadCertificate(id: string, file: File): Promise<{ file_path: string }> {
  return { file_path: `/storage/dsc/${id}/${file.name}` };
}
