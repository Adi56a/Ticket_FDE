import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

function fallbackIspClassification(subject: string, description: string) {
  const text = `${subject} ${description}`.toLowerCase();

  if (
    text.includes('outage') ||
    text.includes('not working') ||
    text.includes('no internet') ||
    text.includes('down') ||
    text.includes('red light') ||
    text.includes('los') ||
    text.includes('complete black') ||
    text.includes('emergency') ||
    text.includes('fiber cut') ||
    text.includes('switch to competitor') ||
    text.includes('cancel')
  ) {
    return {
      priority: 'Urgent',
      category: 'No Internet / Critical Churn Risk',
      reasoning: 'Critical customer churn risk: Active Wi-Fi/broadband blackout. Delayed triage risks immediate cancellation of subscription and loss of recurring revenue.',
      suggestedResolutionTip: 'Prioritize immediate NOC line diagnostics (ONT Rx optical power) and dispatch field tech if fiber fault is confirmed to prevent subscriber churn.'
    };
  }

  if (
    text.includes('disconnect') ||
    text.includes('keeps dropping') ||
    text.includes('unstable') ||
    text.includes('frequent drop') ||
    text.includes('intermittent') ||
    text.includes('packet loss')
  ) {
    return {
      priority: 'High',
      category: 'Intermittent Drops (High Churn Risk)',
      reasoning: 'High retention risk: Recurring Wi-Fi/broadband disconnections cause severe frustration and breach service quality commitments, prompting customer to explore competitor ISPs.',
      suggestedResolutionTip: 'Inspect upstream optical splitters, check Wi-Fi 2.4/5GHz channel congestion, and proactively offer mesh upgrade to retain customer.'
    };
  }

  if (
    text.includes('slow') ||
    text.includes('speed') ||
    text.includes('buffering') ||
    text.includes('mbps') ||
    text.includes('bandwidth') ||
    text.includes('high ping') ||
    text.includes('latency')
  ) {
    return {
      priority: 'Medium',
      category: 'Speed SLA Discrepancy',
      reasoning: 'Moderate retention risk: Delivered speed is below promised subscription tier. Delay in resolution risks customer demanding billing credits or downgrading plan.',
      suggestedResolutionTip: 'Verify customer BNG profile speed allocation and rebalance node capacity during peak evening hours.'
    };
  }

  if (
    text.includes('router') ||
    text.includes('modem') ||
    text.includes('ont') ||
    text.includes('password') ||
    text.includes('range') ||
    text.includes('ssid') ||
    text.includes('mesh') ||
    text.includes('adapter') ||
    text.includes('ethernet')
  ) {
    return {
      priority: 'Medium',
      category: 'Router & CPE Hardware',
      reasoning: 'Operational touchpoint: Customer hardware or premise coverage limitation. Opportunity to improve retention via CPE optimization or Wi-Fi mesh add-on.',
      suggestedResolutionTip: 'Remotely check router reboot logs, verify Wi-Fi radio performance, or recommend an ISP mesh extender.'
    };
  }

  if (
    text.includes('bill') ||
    text.includes('invoice') ||
    text.includes('charge') ||
    text.includes('payment') ||
    text.includes('plan') ||
    text.includes('refund') ||
    text.includes('upgrade') ||
    text.includes('downgrade') ||
    text.includes('receipt')
  ) {
    return {
      priority: 'Medium',
      category: 'Billing & Account Retention',
      reasoning: 'Financial & account risk: Billing discrepancies or disputed charges can lead to payment withholding or customer cancellation if not corrected promptly.',
      suggestedResolutionTip: 'Review billing ledger, verify contract terms, and issue credit note if billing discrepancy occurred.'
    };
  }

  if (
    text.includes('install') ||
    text.includes('new connection') ||
    text.includes('shift') ||
    text.includes('relocation') ||
    text.includes('move') ||
    text.includes('appointment')
  ) {
    return {
      priority: 'Medium',
      category: 'Installation & Onboarding',
      reasoning: 'Revenue activation risk: Delays in physical line provisioning or relocation risk losing new subscribers before service begins.',
      suggestedResolutionTip: 'Check field technician slot availability and ensure fast installation within promised SLA window.'
    };
  }

  if (
    text.includes('thank') ||
    text.includes('great service') ||
    text.includes('appreciate') ||
    text.includes('good job') ||
    text.includes('resolved thanks') ||
    text.includes('kudos')
  ) {
    return {
      priority: 'Low',
      category: 'Customer Praise & Retention Asset',
      reasoning: 'Zero churn risk: Positive customer sentiment and high loyalty asset for company NPS.',
      suggestedResolutionTip: 'Send polite appreciation response, log positive technician feedback, and request a review rating.'
    };
  }

  return {
    priority: 'Low',
    category: 'General Inquiry',
    reasoning: 'Low company risk: Informational query with no direct threat to service continuity or customer retention.',
    suggestedResolutionTip: 'Respond with standard knowledge base guidelines and self-service portal links.'
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const { subject, description } = body || {};

  if (!subject && !description) {
    return res.status(400).json({ error: 'Subject or description is required' });
  }

  const promptText = `
You are the Chief Customer Retention Officer and Operations Triage Lead for an ISP (Internet Service Provider) Broadband & Fiber company.

CRITICAL DIRECTIVE:
You must evaluate and classify this support ticket STRICTLY FROM THE COMPANY'S BUSINESS, FINANCIAL, AND CUSTOMER RETENTION POINT OF VIEW — NOT from a generic customer perspective.

FOR THE ISP COMPANY:
- A query like "Wi-Fi not working", "no internet", or "red LOS light on router" is a CRITICAL/URGENT THREAT to the company because service downtime directly leads to CUSTOMER CHURN (customers cancelling and switching to a competitor ISP), negative public reviews, chargebacks, and severe SLA breach penalties.
- Chronic disconnects, severe speed throttling below paid plans, or unaddressed complaints represent a high churn risk.
- Billing disputes or relocation delays represent medium financial/retention risk.
- Compliments, thank you notes, or general informational questions represent low churn risk.

Evaluate the customer query and return:
1. "priority": Strictly one of ["Low", "Medium", "High", "Urgent"].
   - "Urgent": CRITICAL CHURN & REVENUE RISK. Complete Wi-Fi/fiber outage, total service blackout, red LOS light on router, business/WFH customer blocked, or explicit threat to cancel. Any delay will cause the company to lose the customer immediately.
   - "High": HIGH CHURN RISK. Frequent drops, severe packet loss, persistent daily disconnection, speed severely below advertised tier. Customer is on the verge of switching to a competitor if not fixed swiftly.
   - "Medium": MODERATE REVENUE/ACCOUNT RISK. Billing disputes, erroneous fees, pending line relocation, or hardware configuration issues.
   - "Low": LOW BUSINESS RISK. Compliments/thanks, general questions, self-service password reset guidance.

2. "category": Choose the most accurate tag reflecting the company's operational domain:
   ["No Internet / Critical Churn Risk", "Intermittent Drops (High Churn Risk)", "Speed SLA Discrepancy", "Router & CPE Hardware", "Billing & Account Retention", "Installation & Onboarding", "Customer Praise & Retention Asset", "General Inquiry"]

3. "reasoning": A 1-2 sentence explanation written STRICTLY from the COMPANY'S POINT OF VIEW highlighting the business risk, churn probability, and why this ticket matters to the ISP's bottom line.

4. "suggestedResolutionTip": A 1-sentence technical and customer-retention action tip for the support / resolver team.

Ticket Data:
Subject: "${subject || 'N/A'}"
Description: "${description || 'N/A'}"

Return ONLY a valid JSON object matching this schema:
{
  "priority": "Low" | "Medium" | "High" | "Urgent",
  "category": "string",
  "reasoning": "string",
  "suggestedResolutionTip": "string"
}
`;

  const ai = getAIClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: promptText,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const rawText = response.text || '';
      const parsed = JSON.parse(rawText);

      const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];
      const priority = validPriorities.includes(parsed.priority) ? parsed.priority : 'Medium';

      return res.status(200).json({
        priority,
        category: parsed.category || 'No Internet / Critical Churn Risk',
        reasoning: parsed.reasoning || 'Evaluated for ISP customer retention and business risk.',
        suggestedResolutionTip: parsed.suggestedResolutionTip || 'Inspect network telemetry and prioritize rapid resolution to prevent subscriber churn.',
        source: 'gemini-ai'
      });
    } catch (err: any) {
      console.warn('Vercel Gemini API classification fallback:', err.message);
      const fallback = fallbackIspClassification(subject || '', description || '');
      return res.status(200).json({ ...fallback, source: 'isp-company-risk-engine' });
    }
  }

  const fallback = fallbackIspClassification(subject || '', description || '');
  return res.status(200).json({ ...fallback, source: 'isp-company-risk-engine' });
}
