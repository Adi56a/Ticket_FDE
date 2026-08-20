export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

export interface Ticket {
  id: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  category?: string;
  ai_reasoning?: string;
  suggested_resolution_tip?: string;
  created_at: string;
  replies_count?: number;
}

export interface Reply {
  id: string;
  ticket_id: string;
  body: string;
  created_at: string;
}

export type ActiveScreen = 'submit' | 'resolve';
