import React, { useState, useEffect } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Database, 
  Terminal, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw, 
  Key, 
  ExternalLink, 
  HelpCircle,
  Zap,
  Server
} from 'lucide-react';
import { 
  SUPABASE_SETUP_SQL, 
  testSupabaseConnection, 
  getActiveSupabaseConfig, 
  saveCustomSupabaseConfig, 
  clearCustomSupabaseConfig,
  SupabaseDiagnosticResult 
} from '../lib/supabase';

interface SqlSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigChanged?: () => void;
}

export const SqlSetupModal: React.FC<SqlSetupModalProps> = ({ 
  isOpen, 
  onClose,
  onConfigChanged 
}) => {
  const [activeTab, setActiveTab] = useState<'diagnostics' | 'sql' | 'env'>('diagnostics');
  const [copied, setCopied] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [testing, setTesting] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState<SupabaseDiagnosticResult | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const cfg = getActiveSupabaseConfig();
      setUrlInput(cfg.url);
      setKeyInput(cfg.anonKey);
      runDiagnosticTest();
    }
  }, [isOpen]);

  const runDiagnosticTest = async () => {
    setTesting(true);
    setSaveMessage(null);
    try {
      const result = await testSupabaseConnection();
      setDiagnosticResult(result);
    } catch (e: any) {
      setDiagnosticResult({
        isConfigured: false,
        urlProvided: false,
        anonKeyProvided: false,
        canConnect: false,
        ticketsTableExists: false,
        repliesTableExists: false,
        hasRlsAccess: false,
        errorMessage: e.message,
        advice: 'Check your connection credentials and internet connection.'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim() || !keyInput.trim()) {
      setSaveMessage('Please enter both Supabase Project URL and Anon Key.');
      return;
    }

    saveCustomSupabaseConfig({
      url: urlInput.trim(),
      anonKey: keyInput.trim()
    });

    setSaveMessage('Credentials saved! Testing connection...');
    await runDiagnosticTest();
    if (onConfigChanged) onConfigChanged();
  };

  const handleResetToLocal = () => {
    clearCustomSupabaseConfig();
    setUrlInput('');
    setKeyInput('');
    setSaveMessage('Reset to local storage mode.');
    runDiagnosticTest();
    if (onConfigChanged) onConfigChanged();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy to clipboard', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Supabase Database Connection & Setup
              </h3>
              <p className="text-xs text-slate-500">
                Diagnose connection status, configure keys, or copy SQL tables schema
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50/50 px-6 pt-2 space-x-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`pb-2.5 border-b-2 transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'diagnostics'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Connection & Diagnostics</span>
          </button>

          <button
            onClick={() => setActiveTab('sql')}
            className={`pb-2.5 border-b-2 transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'sql'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>SQL Schema (Postgres)</span>
          </button>

          <button
            onClick={() => setActiveTab('env')}
            className={`pb-2.5 border-b-2 transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === 'env'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Environment Config</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm text-slate-700">
          {activeTab === 'diagnostics' && (
            <div className="space-y-4">
              {/* Diagnostic Status Card */}
              <div className={`p-4 rounded-xl border ${
                diagnosticResult?.canConnect && diagnosticResult?.ticketsTableExists
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                  : diagnosticResult?.canConnect && !diagnosticResult?.ticketsTableExists
                  ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2 font-bold text-xs">
                    {testing ? (
                      <>
                        <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
                        <span>Testing Supabase connection...</span>
                      </>
                    ) : diagnosticResult?.canConnect && diagnosticResult?.ticketsTableExists ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Connected to Supabase PostgreSQL Cluster</span>
                      </>
                    ) : diagnosticResult?.canConnect && !diagnosticResult?.ticketsTableExists ? (
                      <>
                        <AlertCircle className="w-4 h-4 text-amber-600" />
                        <span>Connected to Supabase, but "tickets" table is missing!</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-slate-500" />
                        <span>Running on Local Storage Fallback</span>
                      </>
                    )}
                  </div>

                  <button
                    onClick={runDiagnosticTest}
                    disabled={testing}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 shadow-2xs transition-colors cursor-pointer"
                  >
                    {testing ? 'Checking...' : 'Re-test Now'}
                  </button>
                </div>

                <p className="text-xs leading-relaxed opacity-90">
                  {diagnosticResult?.advice || 'Enter your Supabase URL & Anon key below to connect.'}
                </p>

                {diagnosticResult && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-3 border-t border-slate-200/60">
                    <div className="p-2 rounded bg-white/70">
                      <span className="text-slate-500 block">URL Provided</span>
                      <strong className={diagnosticResult.urlProvided ? 'text-emerald-700' : 'text-slate-600'}>
                        {diagnosticResult.urlProvided ? 'Yes' : 'No'}
                      </strong>
                    </div>
                    <div className="p-2 rounded bg-white/70">
                      <span className="text-slate-500 block">Anon Key</span>
                      <strong className={diagnosticResult.anonKeyProvided ? 'text-emerald-700' : 'text-slate-600'}>
                        {diagnosticResult.anonKeyProvided ? 'Yes' : 'No'}
                      </strong>
                    </div>
                    <div className="p-2 rounded bg-white/70">
                      <span className="text-slate-500 block">Tickets Table</span>
                      <strong className={diagnosticResult.ticketsTableExists ? 'text-emerald-700' : 'text-amber-700'}>
                        {diagnosticResult.ticketsTableExists ? 'Created' : 'Missing'}
                      </strong>
                    </div>
                    <div className="p-2 rounded bg-white/70">
                      <span className="text-slate-500 block">Replies Table</span>
                      <strong className={diagnosticResult.repliesTableExists ? 'text-emerald-700' : 'text-amber-700'}>
                        {diagnosticResult.repliesTableExists ? 'Created' : 'Missing'}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              {/* Troubleshooting explanation */}
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 space-y-1.5">
                <div className="flex items-center space-x-1.5 font-bold text-blue-950">
                  <HelpCircle className="w-4 h-4 text-blue-600" />
                  <span>Why wasn't data appearing in Supabase?</span>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-blue-800">
                  <li>
                    <strong>No credentials yet:</strong> If no Supabase Project URL or Anon Key was configured, the app automatically stored tickets locally in browser memory so you could test right away without crashing.
                  </li>
                  <li>
                    <strong>Missing SQL tables:</strong> Supabase requires the <code>tickets</code> and <code>replies</code> tables to be created first in your Supabase SQL Editor.
                  </li>
                  <li>
                    <strong>Row Level Security (RLS):</strong> The tables must have a policy granting access to the <code>anon</code> public role (all included in our SQL Schema tab).
                  </li>
                </ul>
              </div>

              {/* Quick Connect Inputs */}
              <form onSubmit={handleSaveCredentials} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Connect Your Supabase Project Directly
                </h4>

                {saveMessage && (
                  <p className="text-xs text-blue-700 font-medium">{saveMessage}</p>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://your-project-id.supabase.co"
                    className="w-full px-3 py-2 text-xs bg-white rounded-lg border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supabase Anon Public API Key
                  </label>
                  <input
                    type="password"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full px-3 py-2 text-xs bg-white rounded-lg border border-slate-300 text-slate-900 font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleResetToLocal}
                    className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Clear custom keys (Use Local Storage)
                  </button>

                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
                  >
                    Save & Connect
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'sql' && (
            <div className="space-y-4">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
                <p className="font-bold mb-1">How to run this in Supabase (Takes ~30 seconds):</p>
                <ol className="list-decimal pl-4 space-y-0.5 text-emerald-800">
                  <li>Go to your <strong>Supabase Dashboard</strong> at <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="underline inline-flex items-center">supabase.com <ExternalLink className="w-3 h-3 ml-0.5" /></a></li>
                  <li>Click on your project, then open <strong>SQL Editor</strong> on the left menu.</li>
                  <li>Click <strong>New Query</strong>, paste the SQL below, and click <strong>Run</strong>.</li>
                </ol>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-600 flex items-center space-x-1.5">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>SQL Schema for ISP Broadband Ticketing:</span>
                  </span>
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center space-x-1 px-3 py-1 text-xs font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied to Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy SQL</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed max-h-64 select-all">
                  {SUPABASE_SETUP_SQL}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'env' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                You can also configure Supabase by adding these environment variables in your project's <code>.env</code> file:
              </p>
              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs space-y-1">
                <p className="text-slate-400"># Supabase Project Configuration</p>
                <p className="text-emerald-400">VITE_SUPABASE_URL="https://your-project-id.supabase.co"</p>
                <p className="text-emerald-400">VITE_SUPABASE_ANON_KEY="your-anon-public-key"</p>
              </div>
              <p className="text-xs text-slate-500">
                Once added, rebuild or restart the development server and Supabase queries will run automatically.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            ISP Broadband Customer Support Desk v2.0
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
