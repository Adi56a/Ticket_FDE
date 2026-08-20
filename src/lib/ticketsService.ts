import { Ticket, Reply, TicketPriority, TicketStatus } from '../types';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

const LOCAL_STORAGE_TICKETS_KEY = 'support_app_isp_tickets_v2';
const LOCAL_STORAGE_REPLIES_KEY = 'support_app_isp_replies_v2';

const INITIAL_SAMPLE_TICKETS: Ticket[] = [
  {
    id: 't-101',
    subject: 'Complete Optical Fiber outage - Red LOS light blinking on ONT router',
    description: 'Our home broadband fiber connection went down completely around 30 minutes ago. The LOS light on the Nokia GPON ONT is flashing red. Both 5GHz and 2.4GHz Wi-Fi have no internet access. Both of us work remotely and need urgent help.',
    priority: 'Urgent',
    status: 'Open',
    category: 'No Internet / Outage',
    ai_reasoning: 'Critical network loss with active hardware alarm (LOS red flash) blocking remote work.',
    suggested_resolution_tip: 'Check Optical Power Rx level on OLT port; verify area feeder fiber status.',
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(), // 25 mins ago
  },
  {
    id: 't-102',
    subject: 'Severe speed drop during peak evening hours on 300 Mbps fiber plan',
    description: 'We are subscribed to the 300 Mbps UltraFast fiber plan, but every evening between 7 PM and 11 PM speed drops below 12 Mbps with high latency and video call buffering. Speedtest on wired Cat6 cable shows 14 Mbps down.',
    priority: 'High',
    status: 'In Progress',
    category: 'Slow Speeds & Latency',
    ai_reasoning: 'Substantial bandwidth degradation (14 Mbps vs 300 Mbps paid tier) indicating local node congestion.',
    suggested_resolution_tip: 'Check GPON splitter saturation and verify customer BNG bandwidth profile.',
    created_at: new Date(Date.now() - 1000 * 60 * 110).toISOString(), // ~2 hours ago
  },
  {
    id: 't-103',
    subject: 'Wi-Fi connection keeps dropping every 10-15 minutes on upper floor',
    description: 'Devices connected to the Wi-Fi router disconnect randomly throughout the day. When moving to the second floor, signal drops to 1 bar. Would like to ask about getting a Wi-Fi 6 Mesh extender.',
    priority: 'Medium',
    status: 'In Progress',
    category: 'Router & Hardware',
    ai_reasoning: 'Wi-Fi propagation and coverage limitation across multi-story home layout.',
    suggested_resolution_tip: 'Recommend adding ISP EasyMesh node on 1st floor landing and check 5GHz channel interference.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(), // 6 hours ago
  },
  {
    id: 't-104',
    subject: 'Invoice #FBR-8842 applied previous tenant setup charge by mistake',
    description: 'My latest monthly invoice includes an unexpected $45 installation fee, but I have been on this contract for over 8 months with automatic payments.',
    priority: 'Medium',
    status: 'Open',
    category: 'Billing & Subscriptions',
    ai_reasoning: 'Billing discrepancy involving erroneous one-time installation charge on established account.',
    suggested_resolution_tip: 'Issue $45 credit note in billing system and adjust next invoice cycle.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(), // 14 hours ago
  },
  {
    id: 't-105',
    subject: 'Huge thanks to technician Alex for the fast fiber installation!',
    description: 'Just wanted to give positive feedback for technician Alex who visited yesterday to install our 1 Gbps fiber line. Super clean wiring and helpful setup explanation. Great service!',
    priority: 'Low',
    status: 'Resolved',
    category: 'Customer Praise & Feedback',
    ai_reasoning: 'Customer gratitude and positive field service compliment with no pending technical issue.',
    suggested_resolution_tip: 'Log commendation in technician scorecard and send customer satisfaction thank-you email.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(), // 1 day ago
  }
];

const INITIAL_SAMPLE_REPLIES: Reply[] = [
  {
    id: 'rep-1',
    ticket_id: 't-102',
    body: 'Hello! Our Network Operations Center (NOC) has identified high utilization on the sector optical node. We have scheduled an automated capacity rebalance tonight at 2:00 AM.',
    created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
  {
    id: 'rep-2',
    ticket_id: 't-103',
    body: 'Hi there! We have reviewed your router telemetry. Your dual-band router is currently operating on channel 36 which has neighbor interference. We can also dispatch a Wi-Fi 6 Mesh unit with free shipping.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
  },
  {
    id: 'rep-3',
    ticket_id: 't-105',
    body: 'Thank you so much for the wonderful feedback! We have shared your kind words with Alex and his team supervisor. Enjoy your gigabit speeds!',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  }
];

function getLocalTickets(): Ticket[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_TICKETS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_TICKETS_KEY, JSON.stringify(INITIAL_SAMPLE_TICKETS));
      return INITIAL_SAMPLE_TICKETS;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading localStorage tickets:', err);
    return INITIAL_SAMPLE_TICKETS;
  }
}

function saveLocalTickets(tickets: Ticket[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_TICKETS_KEY, JSON.stringify(tickets));
  } catch (err) {
    console.error('Error writing localStorage tickets:', err);
  }
}

function getLocalReplies(): Reply[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_REPLIES_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_REPLIES_KEY, JSON.stringify(INITIAL_SAMPLE_REPLIES));
      return INITIAL_SAMPLE_REPLIES;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading localStorage replies:', err);
    return INITIAL_SAMPLE_REPLIES;
  }
}

function saveLocalReplies(replies: Reply[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_REPLIES_KEY, JSON.stringify(replies));
  } catch (err) {
    console.error('Error writing localStorage replies:', err);
  }
}

export interface AIClassificationResult {
  priority: TicketPriority;
  category: string;
  reasoning: string;
  suggestedResolutionTip?: string;
  source?: string;
}

export const ticketsService = {
  // Call AI Service to classify ISP broadband tickets
  async classifyTicketWithAI(subject: string, description: string): Promise<AIClassificationResult> {
    try {
      const response = await fetch('/api/classify-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, description }),
      });

      if (response.ok) {
        const data = await response.json();
        return {
          priority: data.priority as TicketPriority,
          category: data.category || 'Broadband Inquiry',
          reasoning: data.reasoning || 'Classified by AI support triage',
          suggestedResolutionTip: data.suggestedResolutionTip || 'Inspect network telemetry',
          source: data.source || 'ai',
        };
      }
    } catch (e) {
      console.warn('Network call to /api/classify-ticket failed, using client heuristic:', e);
    }

    // Client-side fallback if server endpoint is unreachable (Company-Centric Churn Risk)
    const text = `${subject} ${description}`.toLowerCase();
    if (text.includes('outage') || text.includes('not working') || text.includes('no internet') || text.includes('down') || text.includes('red light') || text.includes('los')) {
      return {
        priority: 'Urgent',
        category: 'No Internet / Critical Churn Risk',
        reasoning: 'Critical churn risk for company: Wi-Fi/broadband downtime directly threatens subscriber retention. Immediate response required to prevent customer cancellation.',
        suggestedResolutionTip: 'Check optical power levels on GPON port and dispatch field tech if optical line is severed.',
      };
    }
    if (text.includes('disconnect') || text.includes('dropping') || text.includes('unstable') || text.includes('packet loss')) {
      return {
        priority: 'High',
        category: 'Intermittent Drops (High Churn Risk)',
        reasoning: 'High retention risk for company: Chronic service disconnects degrade customer trust and lead to high probability of switching to a competitor ISP.',
        suggestedResolutionTip: 'Analyze Wi-Fi 2.4/5GHz interference and verify optical splitter saturation.',
      };
    }
    if (text.includes('slow') || text.includes('speed') || text.includes('buffering') || text.includes('mbps')) {
      return {
        priority: 'Medium',
        category: 'Speed SLA Discrepancy',
        reasoning: 'Moderate company risk: Delivered speed is below promised paid plan, risking dispute, negative review, or plan downgrade.',
        suggestedResolutionTip: 'Verify customer bandwidth provisioning profile in BNG and rebalance evening sector load.',
      };
    }
    if (text.includes('bill') || text.includes('invoice') || text.includes('payment') || text.includes('charge')) {
      return {
        priority: 'Medium',
        category: 'Billing & Account Retention',
        reasoning: 'Financial & account risk: Unresolved billing discrepancy can trigger payment withholding or contract termination.',
        suggestedResolutionTip: 'Review billing ledger and issue credit note if erroneous charge occurred.',
      };
    }
    if (text.includes('thank') || text.includes('great') || text.includes('good') || text.includes('appreciate')) {
      return {
        priority: 'Low',
        category: 'Customer Praise & Retention Asset',
        reasoning: 'Zero churn risk: Positive customer loyalty asset strengthening company NPS score.',
        suggestedResolutionTip: 'Send appreciation acknowledgement and log positive technician scorecard rating.',
      };
    }

    return {
      priority: 'Low',
      category: 'General Inquiry',
      reasoning: 'Low risk for company: Standard informational request with no threat to recurring revenue or service continuity.',
      suggestedResolutionTip: 'Provide standard knowledge base link and self-service guidelines.',
    };
  },

  async getTickets(): Promise<{ tickets: Ticket[]; source: 'supabase' | 'local'; error?: string }> {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('tickets')
          .select('*, replies(count)')
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('Supabase fetch tickets error, falling back to local store:', error.message);
          return {
            tickets: getLocalTickets(),
            source: 'local',
            error: `Supabase query note: ${error.message}. Using local storage fallback.`
          };
        }

        const formattedTickets: Ticket[] = (data || []).map((t: any) => ({
          id: t.id,
          subject: t.subject,
          description: t.description,
          priority: (t.priority as TicketPriority) || 'Medium',
          status: (t.status as TicketStatus) || 'Open',
          category: t.category || 'General Inquiry',
          ai_reasoning: t.ai_reasoning || '',
          suggested_resolution_tip: t.suggested_resolution_tip || '',
          created_at: t.created_at,
          replies_count: Array.isArray(t.replies) ? t.replies[0]?.count || 0 : 0
        }));

        return { tickets: formattedTickets, source: 'supabase' };
      } catch (err: any) {
        console.warn('Supabase exception, falling back to local store:', err);
        return {
          tickets: getLocalTickets(),
          source: 'local',
          error: err?.message || 'Error reaching Supabase'
        };
      }
    }

    return { tickets: getLocalTickets(), source: 'local' };
  },

  async createTicket(ticketInput: {
    subject: string;
    description: string;
    priority?: TicketPriority;
    category?: string;
    ai_reasoning?: string;
    suggested_resolution_tip?: string;
  }): Promise<{ ticket: Ticket; source: 'supabase' | 'local'; error?: string }> {
    // 1. If priority or category not supplied, compute with AI triage
    let priority = ticketInput.priority;
    let category = ticketInput.category;
    let aiReasoning = ticketInput.ai_reasoning;
    let suggestedTip = ticketInput.suggested_resolution_tip;

    if (!priority || !category) {
      const aiResult = await this.classifyTicketWithAI(ticketInput.subject, ticketInput.description);
      priority = priority || aiResult.priority;
      category = category || aiResult.category;
      aiReasoning = aiReasoning || aiResult.reasoning;
      suggestedTip = suggestedTip || aiResult.suggestedResolutionTip;
    }

    const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `t-${Date.now()}`;
    const newTicketData = {
      subject: ticketInput.subject.trim(),
      description: ticketInput.description.trim(),
      priority: priority as TicketPriority,
      status: 'Open' as TicketStatus,
      category: category || 'General Inquiry',
      ai_reasoning: aiReasoning || '',
      suggested_resolution_tip: suggestedTip || '',
      created_at: new Date().toISOString(),
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('tickets')
          .insert([newTicketData])
          .select()
          .single();

        if (error) {
          console.warn('Supabase createTicket error, saving to local store:', error.message);
          const fallbackTicket: Ticket = { id: newId, ...newTicketData };
          const list = getLocalTickets();
          saveLocalTickets([fallbackTicket, ...list]);
          return {
            ticket: fallbackTicket,
            source: 'local',
            error: `Supabase note: ${error.message}. Saved locally.`
          };
        }

        return { ticket: data as Ticket, source: 'supabase' };
      } catch (err: any) {
        console.warn('Supabase exception on create, saving locally:', err);
        const fallbackTicket: Ticket = { id: newId, ...newTicketData };
        const list = getLocalTickets();
        saveLocalTickets([fallbackTicket, ...list]);
        return { ticket: fallbackTicket, source: 'local' };
      }
    }

    const localTicket: Ticket = { id: newId, ...newTicketData };
    const list = getLocalTickets();
    saveLocalTickets([localTicket, ...list]);
    return { ticket: localTicket, source: 'local' };
  },

  async updateTicketStatus(
    ticketId: string,
    status: TicketStatus
  ): Promise<{ ticket: Ticket | null; source: 'supabase' | 'local'; error?: string }> {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('tickets')
          .update({ status })
          .eq('id', ticketId)
          .select()
          .single();

        if (error) {
          console.warn('Supabase update status error, updating local:', error.message);
          const list = getLocalTickets();
          const target = list.find((t) => t.id === ticketId);
          if (target) {
            target.status = status;
            saveLocalTickets([...list]);
            return { ticket: target, source: 'local' };
          }
          return { ticket: null, source: 'local', error: error.message };
        }

        return { ticket: data as Ticket, source: 'supabase' };
      } catch (err: any) {
        console.warn('Supabase exception on update status:', err);
      }
    }

    const list = getLocalTickets();
    const target = list.find((t) => t.id === ticketId);
    if (target) {
      target.status = status;
      saveLocalTickets([...list]);
      return { ticket: target, source: 'local' };
    }
    return { ticket: null, source: 'local' };
  },

  async getReplies(ticketId: string): Promise<{ replies: Reply[]; source: 'supabase' | 'local'; error?: string }> {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('replies')
          .select('*')
          .eq('ticket_id', ticketId)
          .order('created_at', { ascending: true });

        if (error) {
          console.warn('Supabase getReplies error, reading local:', error.message);
          const allReplies = getLocalReplies();
          return {
            replies: allReplies.filter((r) => r.ticket_id === ticketId),
            source: 'local'
          };
        }

        return { replies: (data || []) as Reply[], source: 'supabase' };
      } catch (err: any) {
        console.warn('Supabase exception getting replies:', err);
      }
    }

    const allReplies = getLocalReplies();
    return {
      replies: allReplies.filter((r) => r.ticket_id === ticketId),
      source: 'local'
    };
  },

  async createReply(
    ticketId: string,
    body: string
  ): Promise<{ reply: Reply; source: 'supabase' | 'local'; error?: string }> {
    const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}`;
    const newReplyData = {
      ticket_id: ticketId,
      body: body.trim(),
      created_at: new Date().toISOString(),
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('replies')
          .insert([newReplyData])
          .select()
          .single();

        if (error) {
          console.warn('Supabase createReply error, saving local:', error.message);
          const fallbackReply: Reply = { id: newId, ...newReplyData };
          const allReplies = getLocalReplies();
          saveLocalReplies([...allReplies, fallbackReply]);
          return { reply: fallbackReply, source: 'local' };
        }

        return { reply: data as Reply, source: 'supabase' };
      } catch (err: any) {
        console.warn('Supabase exception create reply:', err);
      }
    }

    const fallbackReply: Reply = { id: newId, ...newReplyData };
    const allReplies = getLocalReplies();
    saveLocalReplies([...allReplies, fallbackReply]);
    return { reply: fallbackReply, source: 'local' };
  }
};
