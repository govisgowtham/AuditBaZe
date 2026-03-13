/**
 * Document Management API Service
 * Replace mock implementations with real API calls during backend integration.
 */

export interface UploadPayload {
  subfolder_id: string;
  file: File;
}

export interface DocumentRequestPayload {
  client_id: string;
  business_id?: string;
  subfolder_id?: string;
  document_name: string;
  notes?: string;
}

// GET /api/documents/folders?business_id=xxx
export async function getFolders(businessId: string): Promise<any[]> {
  return [];
}

// GET /api/documents/subfolders?folder_id=xxx
export async function getSubfolders(folderId: string): Promise<any[]> {
  return [];
}

// GET /api/documents/files?subfolder_id=xxx
export async function getFiles(subfolderId: string): Promise<any[]> {
  return [];
}

// POST /api/documents/upload
export async function uploadDocument(data: UploadPayload): Promise<any> {
  return {
    id: "file-uuid",
    file_name: data.file.name,
    file_size: data.file.size,
    mime_type: data.file.type,
    status: "Uploaded",
    uploaded_at: new Date().toISOString(),
  };
}

// DELETE /api/documents/files/:id
export async function deleteDocument(id: string): Promise<{ success: boolean }> {
  return { success: true };
}

// POST /api/documents/request
export async function requestDocument(data: DocumentRequestPayload): Promise<any> {
  return { id: "req-uuid", ...data, status: "Pending", created_at: new Date().toISOString() };
}

// POST /api/documents/share
export async function shareDocument(fileId: string, sharedWith: string, permission: string): Promise<any> {
  return { id: "share-uuid", file_id: fileId, shared_with: sharedWith, permission };
}

// POST /api/documents/share-link
export async function createShareLink(fileId: string, expiresInHours: number): Promise<{ token: string; url: string }> {
  return { token: "mock-token", url: `/share/mock-token` };
}

// GET /api/documents/download/:id
export async function getDownloadUrl(fileId: string): Promise<{ url: string }> {
  return { url: `https://storage.example.com/documents/${fileId}` };
}
