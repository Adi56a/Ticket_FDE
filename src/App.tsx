import React, { useState, useEffect } from 'react';
import { ActiveScreen, Ticket } from './types';
import { ticketsService } from './lib/ticketsService';
import { Navbar } from './components/Navbar';
import { SubmitTicketView } from './components/SubmitTicketView';
import { ResolveTicketsView } from './components/ResolveTicketsView';
import { LoginForm } from './components/LoginForm';
import { SqlSetupModal } from './components/SqlSetupModal';
import { isSupabaseConfigured } from './lib/supabase';
import { authService, AppUser } from './lib/authService';
import { Database } from 'lucide-react';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('submit');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSqlModalOpen, setIsSqlModalOpen] = useState(false);
  const [storageSource, setStorageSource] = useState<'supabase' | 'local'>('local');
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  useEffect(() => {
    checkInitialAuth();
    loadInitialData();

    // Subscribe to auth state updates
    const unsubscribe = authService.onAuthStateChange((user) => {
      setCurrentUser(user);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const checkInitialAuth = async () => {
    try {
      const user = await authService.getCurrentUser();
      setCurrentUser(user);
    } catch (e) {
      console.error('Failed to load initial auth state:', e);
    } finally {
      setIsAuthChecking(false);
    }
  };

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const res = await ticketsService.getTickets();
      setTickets(res.tickets);
      setStorageSource(res.source);
    } catch (err) {
      console.error('Failed to load tickets:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTicketCreated = (newTicket: Ticket) => {
    setTickets((prev) => [newTicket, ...prev]);
  };

  const handleTicketsUpdated = (updatedTickets: Ticket[]) => {
    setTickets(updatedTickets);
  };

  const handleLoginSuccess = (user: AppUser) => {
    setCurrentUser(user);
    setActiveScreen('resolve');
  };

  const handleLogout = async () => {
    await authService.logout();
    setCurrentUser(null);
    // User stays on Screen 2 route, which immediately displays the LoginForm
  };

  const openTicketsCount = tickets.filter(
    (t) => t.status === 'Open' || t.status === 'In Progress'
  ).length;

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans antialiased">
      {/* Top Navbar with Navigation and SQL setup indicator */}
      <Navbar
        activeScreen={activeScreen}
        onNavigate={(screen) => setActiveScreen(screen)}
        openTicketsCount={openTicketsCount}
        totalTicketsCount={tickets.length}
        onOpenSqlModal={() => setIsSqlModalOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Persistence Banner (Subtle and informative) */}
      {!isSupabaseConfigured && (
        <aside aria-label="Database Setup Banner" className="bg-blue-50/80 border-b border-blue-100 py-2 px-4 text-xs text-blue-900">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <Database className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                <strong>Supabase Client:</strong> Configure your Project URL and Anon Key in <code className="bg-blue-100/80 px-1.5 py-0.5 rounded text-[11px] font-mono text-blue-950">Database / Diagnostics</code> to sync tickets and auth directly with Supabase.
              </span>
            </div>
            <button
              onClick={() => setIsSqlModalOpen(true)}
              className="text-blue-700 hover:text-blue-900 font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Open Diagnostics & Setup →
            </button>
          </div>
        </aside>
      )}

      {/* Main Screen Content */}
      <main className="flex-1">
        {isLoading || isAuthChecking ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-medium text-slate-500">Loading support portal...</p>
          </div>
        ) : activeScreen === 'submit' ? (
          /* Screen 1 - Public submit form (no login required) */
          <SubmitTicketView
            onNavigate={(screen) => setActiveScreen(screen)}
            onTicketCreated={handleTicketCreated}
          />
        ) : !currentUser ? (
          /* Screen 2 - Protected route: Show login form if user is not authenticated */
          <LoginForm
            onLoginSuccess={handleLoginSuccess}
            onNavigateToSubmit={() => setActiveScreen('submit')}
          />
        ) : (
          /* Screen 2 - Authenticated Resolver Queue */
          <ResolveTicketsView
            tickets={tickets}
            onTicketsUpdated={handleTicketsUpdated}
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ISP Broadband Customer Support Desk</span>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setIsSqlModalOpen(true)}
              className="hover:text-slate-800 transition-colors cursor-pointer"
            >
              Database & Auth Config
            </button>
            <span>•</span>
            <span>Screen 1: Public Submit</span>
            <span>•</span>
            <span>Screen 2: Staff Resolve & Reply</span>
          </div>
        </div>
      </footer>

      {/* SQL Schema & Connection Setup Modal */}
      <SqlSetupModal
        isOpen={isSqlModalOpen}
        onClose={() => setIsSqlModalOpen(false)}
        onConfigChanged={() => {
          loadInitialData();
          checkInitialAuth();
        }}
      />
    </div>
  );
}
