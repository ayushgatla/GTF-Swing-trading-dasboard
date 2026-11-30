import React, { useState } from 'react';
import { Profile } from '../../types/trading';
import { isSupabaseConfigured, testSupabaseConnection } from '../../lib/supabase';
import { dataService } from '../../lib/storage';
import { formatDate } from '../../lib/formatters';

interface SettingsViewProps {
  profile: Profile;
  onUpdateProfile: (updated: Partial<Profile>) => Promise<Profile>;
  onRefreshData: () => Promise<void>;
  onOpenGrowwImport?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  onRefreshData,
  onOpenGrowwImport
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [totalCapital, setTotalCapital] = useState(profile.totalCapital);
  const [defaultRiskPercentage, setDefaultRiskPercentage] = useState(profile.defaultRiskPercentage);
  const [brokerageValue, setBrokerageValue] = useState(profile.brokerageValue);

  // Supabase Configuration
  const [supabaseUrl, setSupabaseUrl] = useState(localStorage.getItem('custom_supabase_url') || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(localStorage.getItem('custom_supabase_anon_key') || '');
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Backup / Restore state
  const [lastBackup, setLastBackup] = useState<string | null>(dataService.getLastBackupTimestamp());
  const [restoreMessage, setRestoreMessage] = useState<{ success: boolean; text: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      displayName,
      totalCapital: Number(totalCapital),
      defaultRiskPercentage: Number(defaultRiskPercentage),
      brokerageValue: Number(brokerageValue)
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSaveSupabaseConfig = () => {
    if (supabaseUrl.trim()) {
      localStorage.setItem('custom_supabase_url', supabaseUrl.trim());
    } else {
      localStorage.removeItem('custom_supabase_url');
    }

    if (supabaseAnonKey.trim()) {
      localStorage.setItem('custom_supabase_anon_key', supabaseAnonKey.trim());
    } else {
      localStorage.removeItem('custom_supabase_anon_key');
    }

    alert('Supabase credentials saved. Reloading application to initialize client...');
    window.location.reload();
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testSupabaseConnection();
      setTestResult(res);
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'Error testing connection' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleExportJSON = async () => {
    const jsonStr = await dataService.exportFullBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Trading_OS_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setLastBackup(new Date().toISOString());
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const content = evt.target?.result as string;
      if (!content) return;

      const res = await dataService.importFullBackupJSON(content);
      if (res.success) {
        setRestoreMessage({ success: true, text: res.message });
        await onRefreshData();
      } else {
        setRestoreMessage({ success: false, text: res.message });
      }
    };
    reader.readAsText(file);
  };

  const handleCopyMigrationSQL = () => {
    const sqlScript = `-- Schema is in supabase/migrations/20261113000000_initial_schema.sql
-- Run that migration in Supabase SQL Editor to initialize all 11 tables.`;
    navigator.clipboard.writeText(sqlScript);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  return (
    <div className="space-y-6 w-full font-mono">
      {/* Top Title Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-neutral-800">
        <div>
          <h1 className="text-lg font-bold text-white tracking-wider uppercase">
            System Settings &amp; Data Control
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Configure trading capital, disaster recovery backups, and cloud database synchronization.
          </p>
        </div>
      </div>

      {/* Account Profile Preferences */}
      <div className="bg-black border border-neutral-800 p-5">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-900 mb-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Account Capital &amp; Risk Parameters
          </h3>
          {saveSuccess && (
            <span className="text-[11px] text-white font-bold">
              [SAVED SUCCESSFULLY]
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-neutral-400 mb-1">TRADER NAME</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">ACCOUNT CAPITAL (₹)</label>
              <input
                type="number"
                step="1000"
                value={totalCapital}
                onChange={(e) => setTotalCapital(Number(e.target.value))}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">DEFAULT RISK % PER TRADE</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="10"
                value={defaultRiskPercentage}
                onChange={(e) => setDefaultRiskPercentage(Number(e.target.value))}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
              />
              <span className="text-[10px] text-neutral-600 mt-1 block">
                Standard GTF rule: 1.0% to 1.5% max risk
              </span>
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">BROKERAGE (₹ PER ORDER)</label>
              <input
                type="number"
                step="1"
                value={brokerageValue}
                onChange={(e) => setBrokerageValue(Number(e.target.value))}
                className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs font-bold text-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-turbo text-black hover:bg-turbo-neon shadow-[0_0_12px_rgba(0,229,255,0.35)] text-xs font-bold cursor-pointer transition"
            >
              SAVE PARAMETERS
            </button>
          </div>
        </form>
      </div>

      {/* Backup and Restore (Section 16 Mandatory) */}
      <div className="bg-black border border-neutral-800 p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Data Backup &amp; Disaster Recovery
            </h3>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Export offline database backup to JSON or restore from existing file
            </p>
          </div>
          {lastBackup && (
            <span className="text-[11px] text-neutral-500">
              LAST BACKUP: {formatDate(lastBackup)}
            </span>
          )}
        </div>

        {restoreMessage && (
          <div className="border border-neutral-700 bg-neutral-950 p-2.5 text-xs text-white">
            {restoreMessage.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="p-4 border border-neutral-800 bg-neutral-950 flex flex-col justify-between">
            <div>
              <span className="font-bold text-white text-xs block mb-1">IMPORT GROWW REPORT</span>
              <p className="text-[11px] text-neutral-500">
                Upload Groww P&amp;L (.xlsx) or Order History (.csv) to update your trade records.
              </p>
            </div>
            {onOpenGrowwImport && (
              <button
                type="button"
                onClick={onOpenGrowwImport}
                className="mt-4 px-3 py-1.5 bg-turbo text-black hover:bg-turbo-neon shadow-[0_0_12px_rgba(0,229,255,0.35)] text-xs font-bold cursor-pointer transition text-center"
              >
                UPLOAD GROWW FILE
              </button>
            )}
          </div>

          <div className="p-4 border border-neutral-800 bg-neutral-950 flex flex-col justify-between">
            <div>
              <span className="font-bold text-white text-xs block mb-1">EXPORT FULL BACKUP (JSON)</span>
              <p className="text-[11px] text-neutral-500">
                Exports all trades, planned setups, research entries, watchlists, setups, and mistakes.
              </p>
            </div>
            <button
              onClick={handleExportJSON}
              className="mt-4 px-3 py-1.5 bg-neutral-900 text-white border border-neutral-700 hover:border-neutral-500 text-xs font-bold cursor-pointer transition text-center"
            >
              DOWNLOAD BACKUP JSON
            </button>
          </div>

          <div className="p-4 border border-neutral-800 bg-neutral-950 flex flex-col justify-between">
            <div>
              <span className="font-bold text-white text-xs block mb-1">RESTORE DATABASE FROM FILE</span>
              <p className="text-[11px] text-neutral-500">
                Restores complete state from a previously saved JSON backup.
              </p>
            </div>
            <label className="mt-4 px-3 py-1.5 bg-neutral-900 text-turbo border border-turbo/60 hover:bg-turbo/20 text-xs font-bold cursor-pointer transition text-center block">
              SELECT JSON FILE
              <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* Supabase Cloud Connection Panel */}
      <div className="bg-black border border-neutral-800 p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Supabase PostgreSQL Cloud Backend
            </h3>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Connect external Supabase project for persistent multi-device sync
            </p>
          </div>

          <span className="border border-neutral-700 px-2 py-0.5 text-[11px] text-white">
            {isSupabaseConfigured ? '[SUPABASE CONNECTED]' : '[LOCAL MODE ACTIVE]'}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-neutral-400 mb-1">SUPABASE URL</label>
            <input
              type="text"
              placeholder="https://xyzproject.supabase.co"
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-neutral-400 mb-1">SUPABASE ANON KEY</label>
            <input
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsIn..."
              value={supabaseAnonKey}
              onChange={(e) => setSupabaseAnonKey(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 px-3 py-1.5 text-xs text-white"
            />
          </div>

          {testResult && (
            <div className="border border-neutral-700 bg-neutral-950 p-2 text-xs text-white">
              {testResult.message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-900">
            <button
              type="button"
              onClick={handleCopyMigrationSQL}
              className="px-3 py-1.5 bg-black text-neutral-400 border border-neutral-800 hover:text-white text-xs cursor-pointer"
            >
              {copiedSql ? '[MIGRATION PATH COPIED]' : '[VIEW SCHEMA INFO]'}
            </button>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="px-3 py-1.5 bg-black text-white border border-neutral-700 hover:bg-neutral-900 text-xs cursor-pointer"
              >
                {isTesting ? 'TESTING...' : 'TEST CONNECTION'}
              </button>

              <button
                type="button"
                onClick={handleSaveSupabaseConfig}
                className="px-3 py-1.5 bg-white text-black hover:bg-neutral-200 text-xs font-bold cursor-pointer"
              >
                SAVE &amp; RELOAD
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
