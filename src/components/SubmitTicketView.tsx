import React, { useState } from 'react';
import { Ticket, ActiveScreen } from '../types';
import { ticketsService } from '../lib/ticketsService';
import { 
  Send, 
  CheckCircle2, 
  ArrowRight, 
  PlusCircle, 
  AlertCircle, 
  Clock, 
  Sparkles,
  Wifi,
  Bot,
  Zap,
  Info,
  Lightbulb,
  ShieldCheck
} from 'lucide-react';

interface SubmitTicketViewProps {
  onNavigate: (screen: ActiveScreen) => void;
  onTicketCreated: (ticket: Ticket) => void;
}

const ISP_EXAMPLE_TEMPLATES = [
  {
    label: 'Red LOS light on router',
    subject: 'Complete Optical Fiber outage - Red LOS light blinking on router',
    description: 'Our home broadband went down completely. The LOS light on the GPON router is flashing red. Wi-Fi has no internet connection. Both of us work from home and need urgent assistance.',
  },
  {
    label: 'Slow evening speed',
    subject: 'Speed dropping to 10 Mbps on 300 Mbps fiber plan during peak hours',
    description: 'Every evening between 8 PM and 11 PM our download speed drops below 10 Mbps with high latency and video call buffering. Tested on wired Ethernet cable.',
  },
  {
    label: 'Wi-Fi drops on 2nd floor',
    subject: 'Wi-Fi disconnects frequently on upstairs bedrooms',
    description: 'The router downstairs works fine, but our laptops and phones upstairs lose Wi-Fi signal constantly. Inquiring about a Wi-Fi 6 Mesh extender.',
  },
  {
    label: 'Invoice fee question',
    subject: 'Invoice #FBR-9012 shows unexpected setup fee charge',
    description: 'My monthly bill has an extra $35 charge listed for technician setup, but I am an existing customer on a 1-year contract.',
  },
  {
    label: 'Thank you note',
    subject: 'Appreciation for technician David for smooth gigabit installation',
    description: 'Just wanted to share positive feedback for technician David who installed our fiber cable yesterday. Clean cabling, polite and very knowledgeable!',
  },
];

export const SubmitTicketView: React.FC<SubmitTicketViewProps> = ({
  onNavigate,
  onTicketCreated,
}) => {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionPhase, setSubmissionPhase] = useState<'idle' | 'ai-analyzing' | 'saving'>('idle');
  const [submittedTicket, setSubmittedTicket] = useState<Ticket | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setErrorMessage('Please provide a subject for your broadband ticket.');
      return;
    }
    if (!description.trim()) {
      setErrorMessage('Please provide a detailed description of the Wi-Fi or broadband issue.');
      return;
    }

    setIsSubmitting(true);
    setSubmissionPhase('ai-analyzing');
    setErrorMessage(null);

    try {
      // Step 1: AI analysis and ticket creation
      const result = await ticketsService.createTicket({
        subject,
        description,
      });

      setSubmissionPhase('saving');
      setSubmittedTicket(result.ticket);
      onTicketCreated(result.ticket);
    } catch (err: any) {
      console.error('Failed to submit ticket:', err);
      setErrorMessage(err.message || 'An error occurred while creating your ticket.');
    } finally {
      setIsSubmitting(false);
      setSubmissionPhase('idle');
    }
  };

  const handleApplyTemplate = (template: typeof ISP_EXAMPLE_TEMPLATES[0]) => {
    setSubject(template.subject);
    setDescription(template.description);
    setErrorMessage(null);
  };

  const handleResetForm = () => {
    setSubject('');
    setDescription('');
    setSubmittedTicket(null);
    setErrorMessage(null);
  };

  if (submittedTicket) {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 text-center animate-in fade-in zoom-in-95 duration-200">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3.5 border border-emerald-200 shadow-xs">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ticket Logged & AI-Classified</span>
          </span>

          <h2 className="text-2xl font-bold text-slate-900 mb-1.5">
            Support Request Submitted
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mb-6">
            Your broadband ticket has been triaged by AI and dispatched to the ISP technical support queue.
          </p>

          {/* AI Triage Card */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 text-left mb-6 space-y-4">
            {/* Header with Reference & Priority */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">
                  Reference ID
                </span>
                <p className="text-xs font-mono font-medium text-slate-800">
                  {submittedTicket.id}
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-500 font-medium">AI Priority:</span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                  submittedTicket.priority === 'Urgent'
                    ? 'bg-red-100 text-red-800 border-red-200'
                    : submittedTicket.priority === 'High'
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : submittedTicket.priority === 'Medium'
                    ? 'bg-blue-100 text-blue-800 border-blue-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}>
                  {submittedTicket.priority} Priority
                </span>
              </div>
            </div>

            {/* AI Category / Tag & Reasoning */}
            <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900 flex items-center space-x-1.5">
                  <Bot className="w-4 h-4 text-blue-600" />
                  <span>AI ISP Tag: <strong>{submittedTicket.category || 'Broadband Inquiry'}</strong></span>
                </span>
                <span className="text-[10px] uppercase font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                  Auto-Triaged
                </span>
              </div>
              {submittedTicket.ai_reasoning && (
                <p className="text-xs text-blue-800 leading-relaxed">
                  <strong>AI Assessment:</strong> {submittedTicket.ai_reasoning}
                </p>
              )}
            </div>

            {/* Ticket Subject & Description */}
            <div>
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">
                Subject
              </span>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {submittedTicket.subject}
              </p>
            </div>

            <div>
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-bold">
                Customer Query
              </span>
              <p className="text-xs text-slate-700 mt-0.5 line-clamp-3 bg-white p-2.5 rounded-lg border border-slate-200/80">
                {submittedTicket.description}
              </p>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-200/70">
              <span className="flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Logged {new Date(submittedTicket.created_at).toLocaleTimeString()}</span>
              </span>
              <span className="text-blue-600 font-semibold">Status: {submittedTicket.status}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              id="btn-view-all-tickets-confirmation"
              onClick={() => onNavigate('resolve')}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm transition-all focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              <span>View in Resolution Queue</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              id="btn-submit-another-ticket"
              onClick={handleResetForm}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-sm transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Submit another ticket</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      {/* Header with ISP Brand Context */}
      <div className="mb-6">
        <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 mb-1">
          <Wifi className="w-4 h-4" />
          <span>High-Speed Fiber & Broadband Customer Helpdesk</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Submit Support Ticket
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Report Wi-Fi issues, slow speeds, hardware problems, billing questions, or send feedback.
        </p>
      </div>

      {/* AI Triage Information Callout */}
      <div className="mb-6 p-3.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50/60 border border-blue-200/80 flex items-start space-x-3 shadow-2xs">
        <div className="p-1.5 rounded-lg bg-blue-600 text-white shrink-0 mt-0.5">
          <Bot className="w-4 h-4" />
        </div>
        <div className="text-xs text-slate-700 space-y-0.5">
          <div className="flex items-center space-x-2 font-bold text-slate-900">
            <span>AI Automated Triage & Priority Assignment</span>
            <span className="px-1.5 py-0.2 rounded text-[10px] bg-blue-100 text-blue-800 uppercase font-semibold">Active</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            You don't need to choose a priority. Our AI reads your ISP broadband query, categorizes the issue (outage, speed, router, billing, praise), and assigns the appropriate urgency level automatically for the engineering team.
          </p>
        </div>
      </div>

      {/* Quick Test Templates */}
      <div className="mb-6 space-y-2">
        <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-500">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          <span>Quick fill ISP example scenarios:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ISP_EXAMPLE_TEMPLATES.map((tmpl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleApplyTemplate(tmpl)}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 transition-all font-medium shadow-2xs"
            >
              {tmpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start space-x-2.5 animate-in fade-in">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-xs uppercase tracking-wider text-red-900">Validation Error</p>
                <p className="text-xs mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Subject Field */}
          <div>
            <label htmlFor="ticket-subject" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Subject / Issue Summary <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="ticket-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Red LOS light flashing on GPON ONT router or speed drop in evening"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors shadow-2xs"
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Summarize what's happening with your Wi-Fi, broadband connection, or account.
            </p>
          </div>

          {/* Description Field */}
          <div>
            <label htmlFor="ticket-description" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Detailed Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="ticket-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your issue in detail: router light status, affected devices, frequency of disconnects, speed test results, or specific questions..."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors shadow-2xs resize-y"
              required
            />
            <p className="text-xs text-slate-500 mt-1 flex justify-between">
              <span>Mention any router lights (e.g. PON, LOS, Internet), device names, or error codes.</span>
              <span>{description.length} characters</span>
            </p>
          </div>

          {/* Submit Action Button with AI Processing State */}
          <div className="pt-2">
            <button
              id="btn-submit-ticket"
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center space-x-2 py-3 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-sm shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>
                    {submissionPhase === 'ai-analyzing'
                      ? 'AI Analyzing Issue & Assigning Priority...'
                      : 'Dispatching Ticket to Queue...'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Submit Ticket (AI Triage)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
