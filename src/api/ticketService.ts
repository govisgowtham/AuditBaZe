/**
 * Ticket System API Service
 * Replace mock implementations with real API calls during backend integration.
 */

export interface TicketPayload {
  client_id: string;
  business_id?: string;
  work_type: string;
  description?: string;
  work_date: string;
  assigned_employee_id?: string;
  amount: number;
}

// GET /api/tickets
export async function getTickets(): Promise<any[]> {
  return [];
}

// GET /api/tickets/:id
export async function getTicketById(id: string): Promise<any> {
  return { id, ticket_number: "TKT-00001", status: "Pending" };
}

// POST /api/tickets
export async function createTicket(data: TicketPayload): Promise<any> {
  return { id: "tkt-uuid", ticket_number: "TKT-00001", ...data, status: "Pending" };
}

// PUT /api/tickets/:id
export async function updateTicket(id: string, data: Partial<TicketPayload>): Promise<any> {
  return { id, ...data };
}

// PUT /api/tickets/:id/status
export async function updateTicketStatus(id: string, status: string): Promise<any> {
  return { id, status };
}

// DELETE /api/tickets/:id
export async function deleteTicket(id: string): Promise<{ success: boolean }> {
  return { success: true };
}
