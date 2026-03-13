/**
 * Notification System API Service
 * Replace mock implementations with real API calls during backend integration.
 */

// GET /api/notifications
export async function getNotifications(userId: string): Promise<any[]> {
  return [];
}

// PUT /api/notifications/:id/read
export async function markAsRead(notificationId: string): Promise<{ success: boolean }> {
  return { success: true };
}

// PUT /api/notifications/read-all
export async function markAllAsRead(userId: string): Promise<{ success: boolean }> {
  return { success: true };
}

// POST /api/notifications
export async function createNotification(data: {
  user_id: string;
  title: string;
  message: string;
  type: string;
  link?: string;
}): Promise<any> {
  return { id: "notif-uuid", ...data, is_read: false, created_at: new Date().toISOString() };
}

// DELETE /api/notifications/:id
export async function deleteNotification(id: string): Promise<{ success: boolean }> {
  return { success: true };
}
