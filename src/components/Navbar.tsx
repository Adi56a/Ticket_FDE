import React from 'react';
import { ActiveScreen } from '../types';
import { PlusCircle, Inbox, Database, Wifi, Sparkles, LogOut, Lock, User } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { AppUser } from '../lib/authService';

interface NavbarProps {
  activeScreen: ActiveScreen;
  onNavigate: (screen: ActiveScreen) => void;
  openTicketsCount: number;
  totalTicketsCount: number;
  onOpenSqlModal: () => void;
  currentUser?: AppUser | null;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeScreen,
  onNavigate,
  openTicketsCount,
  onOpenSqlModal,
  currentUser,
  onLogout,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <div 
            className="flex items-center space-x-3 cursor-pointer select-none" 
            onClick={() => onNavigate('submit')}
          >
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  BroadbandDesk
                </span>
                <span className="inline-flex items-center space-x-1 text-[10px] font-bold px-1.5 py-0.2 rounded bg-blue-100 text-blue-800 uppercase tracking-wider">
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>AI Triage</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
                ISP Fiber & Wi-Fi Support
              </p>
            </div>
          </div>

          {/* Navigation Controls */}
          <nav className="flex items-center space-x-1 sm:space-x-2">
            <button
              id="nav-btn-submit-ticket"
              onClick={() => onNavigate('submit')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeScreen === 'submit'
                  ? 'bg-blue-50 text-blue-700 shadow-2xs ring-1 ring-blue-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Submit Ticket</span>
            </button>

            <button
              id="nav-btn-resolve-tickets"
              onClick={() => onNavigate('resolve')}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeScreen === 'resolve'
                  ? 'bg-blue-50 text-blue-700 shadow-2xs ring-1 ring-blue-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {currentUser ? <Inbox className="w-4 h-4" /> : <Lock className="w-4 h-4 text-slate-500" />}
              <span>Resolver Queue</span>
              {openTicketsCount > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-0.2 text-[11px] font-bold rounded-full bg-blue-600 text-white shadow-2xs">
                  {openTicketsCount}
                </span>
              )}
            </button>
          </nav>

          {/* Database connection & Auth buttons */}
          <div className="flex items-center space-x-2">
            <button
              onClick={onOpenSqlModal}
              title="Click to check Supabase Connection & Diagnostics"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 shadow-2xs transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden md:inline">
                {isSupabaseConfigured ? 'Supabase' : 'Database'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  isSupabaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            </button>

            {currentUser && onLogout && (
              <button
                onClick={onLogout}
                title="Log out"
                className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Logout</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
