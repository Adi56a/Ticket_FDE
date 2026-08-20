import React, { useState, useEffect } from 'react';
import { Ticket, Reply, TicketStatus, TicketPriority } from '../types';
import { ticketsService } from '../lib/ticketsService';
import { AppUser } from '../lib/authService';
import { 
  Inbox, 
  Search, 
  Clock, 
  MessageSquare, 
  Send, 
  Check, 
  ChevronRight, 
  RefreshCw, 
  CheckCircle2,
  Calendar,
  Sparkles,
  Bot,
  Wifi,
  Tag,
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
  Radio,
  LogOut,
  User
} from 'lucide-react';

interface ResolveTicketsViewProps {
  tickets: Ticket[];
  onTicketsUpdated: (tickets: Ticket[]) => void;
  currentUser?: AppUser | null;
  onLogout?: () => void;
}

export const ResolveTicketsView: React.FC<ResolveTicketsViewProps> = ({
  tickets,
  onTicketsUpdated,
  currentUser,
  onLogout,
}) => {
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'All' | TicketStatus>('All');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    tickets.length > 0 ? tickets[0].id : null
  );
  
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(
    tickets.length > 0 ? tickets[0] : null
  );

  // Detail view state
  const [currentStatus, setCurrentStatus] = useState<TicketStatus>('Open');
  const [replies, setReplies] = useState<Reply[]>([]);
  const [isLoadingReplies, setIsLoadingReplies] = useState(false);
  const [newReplyBody, setNewReplyBody] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [statusSaveSuccess, setStatusSaveSuccess] = useState(false);
  const [replySuccessMessage, setReplySuccessMessage] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sync selectedTicket when tickets prop or selectedTicketId changes
  useEffect(() => {
    if (selectedTicketId) {
      const match = tickets.find((t) => t.id === selectedTicketId);
      if (match) {
        setSelectedTicket(match);
        setCurrentStatus(match.status);
      }
    } else if (tickets.length > 0) {
      setSelectedTicketId(tickets[0].id);
      setSelectedTicket(tickets[0]);
      setCurrentStatus(tickets[0].status);
    } else {
      setSelectedTicket(null);
    }
  }, [selectedTicketId, tickets]);

  // Load replies whenever selected ticket changes
  useEffect(() => {
    if (selectedTicket?.id) {
      loadReplies(selectedTicket.id);
    } else {
      setReplies([]);
    }
  }, [selectedTicket?.id]);

  const loadReplies = async (ticketId: string) => {
    setIsLoadingReplies(true);
    try {
      const res = await ticketsService.getReplies(ticketId);
      setReplies(res.replies || []);
    } catch (err) {
      console.error('Failed to load replies:', err);
    } finally {
      setIsLoadingReplies(false);
    }
  };

  const handleRefreshTickets = async () => {
    setIsRefreshing(true);
    try {
      const res = await ticketsService.getTickets();
      onTicketsUpdated(res.tickets);
      if (selectedTicketId) {
        loadReplies(selectedTicketId);
      }
    } catch (err) {
      console.error('Error refreshing tickets:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleStatusChange = (newStatus: TicketStatus) => {
    setCurrentStatus(newStatus);
  };

  const handleSaveStatus = async () => {
    if (!selectedTicket) return;
    setIsSavingStatus(true);
    setStatusSaveSuccess(false);

    try {
      const result = await ticketsService.updateTicketStatus(selectedTicket.id, currentStatus);
      if (result.ticket) {
        const updatedList = tickets.map((t) =>
          t.id === selectedTicket.id ? { ...t, status: currentStatus } : t
        );
        onTicketsUpdated(updatedList);
        setSelectedTicket({ ...selectedTicket, status: currentStatus });
        setStatusSaveSuccess(true);
        setTimeout(() => setStatusSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setIsSavingStatus(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !newReplyBody.trim()) return;

    setIsSendingReply(true);
    try {
      const res = await ticketsService.createReply(selectedTicket.id, newReplyBody);
      setReplies((prev) => [...prev, res.reply]);
      setNewReplyBody('');
      setReplySuccessMessage(true);
      setTimeout(() => setReplySuccessMessage(false), 2500);

      // Auto update status if currently Open and replied
      if (currentStatus === 'Open') {
        setCurrentStatus('In Progress');
        await ticketsService.updateTicketStatus(selectedTicket.id, 'In Progress');
        const updatedList = tickets.map((t) =>
          t.id === selectedTicket.id ? { ...t, status: 'In Progress' } : t
        );
        onTicketsUpdated(updatedList);
        setSelectedTicket((prev) => (prev ? { ...prev, status: 'In Progress' } : null));
      }
    } catch (err) {
      console.error('Failed to post reply:', err);
    } finally {
      setIsSendingReply(false);
    }
  };

  // Categories list extracted from tickets
  const uniqueCategories = Array.from(
    new Set(tickets.map((t) => t.category).filter(Boolean))
  ) as string[];

  // Filtered tickets
  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus =
      selectedStatusFilter === 'All' || ticket.status === selectedStatusFilter;
    const matchesCategory =
      selectedCategoryFilter === 'All' || ticket.category === selectedCategoryFilter;
    const matchesSearch =
      ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ticket.category && ticket.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (ticket.ai_reasoning && ticket.ai_reasoning.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesCategory && matchesSearch;
  });

  const countByStatus = {
    All: tickets.length,
    Open: tickets.filter((t) => t.status === 'Open').length,
    'In Progress': tickets.filter((t) => t.status === 'In Progress').length,
    Resolved: tickets.filter((t) => t.status === 'Resolved').length,
  };

  const getPriorityBadgeClass = (priority: TicketPriority) => {
    switch (priority) {
      case 'Urgent':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'High':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Medium':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Low':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadgeClass = (status: TicketStatus) => {
    switch (status) {
      case 'Open':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'In Progress':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Resolved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      {/* Header with ISP Resolver Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 mb-1">
            <Radio className="w-3.5 h-3.5" />
            <span>ISP Technical Triage & Resolution Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center space-x-3">
            <span>Ticket Resolution Queue</span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {tickets.length} tickets
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Triage customer Wi-Fi & broadband issues prioritized by AI, review technical recommendations, and respond.
          </p>
        </div>

        <div className="flex items-center space-x-2.5 self-start sm:self-auto">
          {currentUser && (
            <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs">
              <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
                {currentUser.email.charAt(0).toUpperCase()}
              </div>
              <span className="font-medium truncate max-w-[140px]" title={currentUser.email}>
                {currentUser.email}
              </span>
            </div>
          )}

          <button
            onClick={handleRefreshTickets}
            disabled={isRefreshing}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
            title="Refresh ticket queue from database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-500'}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          {onLogout && (
            <button
              id="btn-staff-logout"
              onClick={onLogout}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 shadow-2xs transition-colors cursor-pointer"
              title="Log out of resolver queue"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Left is Tickets List, Right is Detail & Reply View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Filter & Ticket Cards List */}
        <div className="lg:col-span-5 space-y-3.5">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by issue, tag, or keywords..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-2xs"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center space-x-1 p-1 bg-slate-100/90 rounded-xl border border-slate-200 text-xs font-medium overflow-x-auto">
            {(['All', 'Open', 'In Progress', 'Resolved'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setSelectedStatusFilter(status)}
                className={`flex-1 py-1.5 px-2.5 rounded-lg whitespace-nowrap transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                  selectedStatusFilter === status
                    ? 'bg-white text-slate-900 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    selectedStatusFilter === status
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {countByStatus[status]}
                </span>
              </button>
            ))}
          </div>

          {/* Category Filter Chips */}
          {uniqueCategories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto py-1 text-[11px]">
              <button
                onClick={() => setSelectedCategoryFilter('All')}
                className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-all ${
                  selectedCategoryFilter === 'All'
                    ? 'bg-blue-600 text-white font-semibold shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                All Tags
              </button>
              {uniqueCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-all ${
                    selectedCategoryFilter === cat
                      ? 'bg-blue-600 text-white font-semibold shadow-2xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Ticket Cards */}
          <div className="space-y-2.5 max-h-[calc(100vh-290px)] overflow-y-auto pr-1">
            {filteredTickets.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
                <Inbox className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">No tickets found</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {searchQuery ? 'Try clearing your search term.' : 'No tickets match the selected filters.'}
                </p>
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const isSelected = selectedTicket?.id === ticket.id;
                return (
                  <div
                    key={ticket.id}
                    id={`ticket-card-${ticket.id}`}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                      isSelected
                        ? 'bg-blue-50/40 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-2xs'
                    }`}
                  >
                    {/* Header: AI Category Tag & Priority Badge */}
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80">
                        <Tag className="w-2.5 h-2.5 text-slate-500" />
                        <span className="truncate max-w-[170px]">{ticket.category || 'Broadband Inquiry'}</span>
                      </span>

                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadgeClass(ticket.priority)}`}>
                        {ticket.priority} Priority
                      </span>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 mb-1">
                      {ticket.subject}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2 mb-2.5 leading-relaxed">
                      {ticket.description}
                    </p>

                    {/* Footer with Status and Date */}
                    <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadgeClass(ticket.status)}`}>
                          {ticket.status}
                        </span>
                        {ticket.ai_reasoning && (
                          <span className="inline-flex items-center space-x-1 text-[10px] text-blue-700 font-medium" title={ticket.ai_reasoning}>
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>AI Classified</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-1 text-slate-400 text-[11px]">
                        <Clock className="w-3 h-3" />
                        <span>{formatDate(ticket.created_at)}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Ticket Detail View + AI Insights + Status Modifier + Reply Thread */}
        <div className="lg:col-span-7">
          {selectedTicket ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in-50 duration-150">
              {/* Header section with Status selector & Save button */}
              <div className="p-5 sm:p-6 bg-slate-50/80 border-b border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-medium text-slate-500">
                      #{selectedTicket.id.slice(0, 8)}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getPriorityBadgeClass(selectedTicket.priority)}`}>
                      {selectedTicket.priority} Priority
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                      {selectedTicket.category || 'Broadband Inquiry'}
                    </span>
                  </div>

                  {/* Status Dropdown + Save Button */}
                  <div className="flex items-center space-x-2">
                    <label htmlFor="ticket-status-select" className="text-xs font-semibold text-slate-600">
                      Status:
                    </label>
                    <select
                      id="ticket-status-select"
                      value={currentStatus}
                      onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>

                    <button
                      id="btn-save-ticket-status"
                      onClick={handleSaveStatus}
                      disabled={isSavingStatus || currentStatus === selectedTicket.status}
                      className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        currentStatus !== selectedTicket.status
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isSavingStatus ? (
                        <>
                          <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Save Status</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {statusSaveSuccess && (
                  <div className="mb-3 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-1.5 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Ticket status updated to <strong>{selectedTicket.status}</strong></span>
                  </div>
                )}

                <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {selectedTicket.subject}
                </h2>

                <div className="flex items-center space-x-3 mt-2 text-xs text-slate-500">
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Logged {formatDate(selectedTicket.created_at)}</span>
                  </span>
                  <span>•</span>
                  <span>Status: <strong className="text-slate-800">{selectedTicket.status}</strong></span>
                </div>
              </div>

              {/* AI Triage & Engineering Insights Card */}
              <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-50/70 to-indigo-50/50 border-b border-blue-100">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="p-1 rounded bg-blue-600 text-white">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-blue-900">
                      AI Triage Summary & ISP Engineering Note
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                    Assigned by AI
                  </span>
                </div>

                <div className="space-y-2 text-xs text-slate-700">
                  {selectedTicket.ai_reasoning ? (
                    <p className="leading-relaxed">
                      <strong className="text-blue-900 font-semibold">Classification Reason:</strong>{' '}
                      {selectedTicket.ai_reasoning}
                    </p>
                  ) : (
                    <p className="leading-relaxed text-slate-500 italic">
                      AI classification active on all new submissions.
                    </p>
                  )}

                  {selectedTicket.suggested_resolution_tip && (
                    <div className="p-2.5 rounded-lg bg-white/80 border border-blue-200/80 flex items-start space-x-2 text-xs text-slate-800">
                      <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-slate-900 font-semibold">Suggested Action / Diagnostics:</strong>{' '}
                        <span>{selectedTicket.suggested_resolution_tip}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Description Section */}
              <div className="p-5 sm:p-6 border-b border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Customer Query Description
                </h4>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {selectedTicket.description}
                </div>
              </div>

              {/* Conversation / Replies Section */}
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Reply Thread ({replies.length})</span>
                  </h4>
                  {isLoadingReplies && (
                    <span className="text-xs text-slate-400">Loading replies...</span>
                  )}
                </div>

                {/* List of Replies */}
                <div className="space-y-3">
                  {replies.length === 0 ? (
                    <div className="text-center py-6 px-4 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                      <MessageSquare className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                      <p className="text-xs font-medium text-slate-600">No replies yet on this ticket</p>
                      <p className="text-[11px] text-slate-400">Type a response below to communicate with the customer or log resolution steps.</p>
                    </div>
                  ) : (
                    replies.map((reply, idx) => (
                      <div
                        key={reply.id || idx}
                        className="p-4 rounded-xl bg-blue-50/40 border border-blue-100 text-sm space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-semibold text-blue-900 flex items-center space-x-1">
                            <span className="w-2 h-2 rounded-full bg-blue-600" />
                            <span>ISP Support Agent</span>
                          </span>
                          <span>{formatDate(reply.created_at)}</span>
                        </div>
                        <p className="text-slate-800 whitespace-pre-wrap leading-relaxed text-xs sm:text-sm">
                          {reply.body}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Reply Form */}
                <form onSubmit={handleSendReply} className="pt-2 space-y-3">
                  {replySuccessMessage && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-1.5 animate-in fade-in">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Reply sent and saved to ticket thread!</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="reply-body-input" className="block text-xs font-semibold text-slate-700 mb-1">
                      Post Support Reply
                    </label>
                    <textarea
                      id="reply-body-input"
                      rows={3}
                      value={newReplyBody}
                      onChange={(e) => setNewReplyBody(e.target.value)}
                      placeholder="Write your response, technician appointment dispatch note, or resolution confirmation..."
                      className="w-full p-3 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-2xs resize-y"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-slate-500">
                      Sending a reply automatically moves "Open" tickets to "In Progress".
                    </p>
                    <button
                      id="btn-send-ticket-reply"
                      type="submit"
                      disabled={isSendingReply || !newReplyBody.trim()}
                      className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-xs shadow-xs transition-all cursor-pointer"
                    >
                      {isSendingReply ? (
                        <>
                          <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Reply</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
              <Inbox className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">No Ticket Selected</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Select a support ticket from the list on the left to review its AI priority, technical diagnostics, and reply.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
