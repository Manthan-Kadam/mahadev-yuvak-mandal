import React from 'react';
import { 
  Plus, 
  Share2, 
  QrCode, 
  Download, 
  Upload, 
  Printer, 
  FileSpreadsheet, 
  Settings as SettingsIcon,
  Sparkles,
  Users,
  Bell,
  Bot,
  Lock,
  Unlock
} from 'lucide-react';

export const Header = ({ 
  settings, 
  lang, 
  setLang, 
  isAdmin = false,
  onOpenAdminLogin,
  onLockAdmin,
  onOpenAddMember, 
  onOpenSelfJoin,
  onOpenWhatsAppReport, 
  onOpenAutoReminder,
  onOpenBotModal,
  onOpenUpiSettings,
  onExportBackup,
  onImportBackup,
  onExportCsv
}) => {
  const isGu = lang === 'gu';

  const handlePrint = () => {
    window.print();
  };

  return (
    <header className="bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 text-white shadow-lg sticky top-0 z-30 no-print">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4">
          
          {/* Logo & Mandal Title */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-2xl sm:text-3xl shadow-inner shadow-black/10 flex-shrink-0">
              🚩
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white drop-shadow-sm truncate">
                  {settings.mandalName}
                </h1>
                <span className="bg-amber-300 text-amber-950 text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded-full shadow-sm flex-shrink-0">
                  {settings.year}
                </span>
              </div>
              <p className="text-orange-100 text-xs sm:text-sm font-medium opacity-90 flex items-center gap-1.5 mt-0.5 truncate">
                <span>{settings.tagline}</span>
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            
            {/* Language Toggle */}
            <button
              onClick={() => setLang(isGu ? 'en' : 'gu')}
              className="bg-white/10 hover:bg-white/20 active:scale-95 transition px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/20 backdrop-blur-sm flex items-center gap-1.5 cursor-pointer"
              title="Change Language"
            >
              <span>🌐</span>
              <span>{isGu ? 'English' : 'ગુજરાતી'}</span>
            </button>

            {/* WhatsApp Group Report (Visible to all, Admin PIN required to open/send) */}
            <button
              onClick={onOpenWhatsAppReport}
              className="bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
              title={isGu ? 'વોટ્સએપ ગ્રૂપ રિપોર્ટ (Admin Only)' : 'WhatsApp Group Report (Admin Only)'}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isGu ? 'વોટ્સએપ રિપોર્ટ' : 'WhatsApp Report'}</span>
            </button>

            {/* 1st of Month Reminder Queue (Visible to all, Admin PIN required to send) */}
            {onOpenAutoReminder && (
              <button
                onClick={onOpenAutoReminder}
                className="bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold px-3 py-1.5 rounded-lg text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer animate-pulse"
                title={isGu ? '૧ તારીખ માસિક રીમાઇન્ડર (Admin Only)' : '1st of Month Auto-Reminder (Admin Only)'}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{isGu ? '૧ તારીખ રીમાઇન્ડર' : '1st Reminder'}</span>
              </button>
            )}

            {/* Auto WhatsApp Bot Control (Visible to all, Admin PIN required to dispatch) */}
            {onOpenBotModal && (
              <button
                onClick={onOpenBotModal}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer border border-emerald-400/50"
                title={isGu ? 'ઓટોમેટિક WhatsApp સેન્ડર બોટ (Admin Only)' : 'Automatic Background WhatsApp Bot (Admin Only)'}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>{isGu ? '🤖 ઓટો બોટ' : 'Auto Bot'}</span>
              </button>
            )}

            {/* UPI QR & Details */}
            <button
              onClick={onOpenUpiSettings}
              className="bg-amber-500/80 hover:bg-amber-500 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer border border-white/20"
              title={isGu ? 'UPI QR અને સેટિંગ્સ' : 'UPI QR & Settings'}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{isGu ? 'UPI / QR' : 'UPI / QR'}</span>
            </button>

            {/* Self Join Button for any member */}
            {onOpenSelfJoin && (
              <button
                onClick={onOpenSelfJoin}
                className="bg-amber-300 hover:bg-amber-200 text-amber-950 font-extrabold px-3 py-1.5 rounded-lg text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95 border border-amber-400"
                title={isGu ? 'કોઈપણ વ્યક્તિ સભ્ય તરીકે જાતે જોડાઈ શકે છે' : 'Join as a Member'}
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-700" />
                <span>{isGu ? '✨ જાતે જોડાઓ' : 'Join'}</span>
              </button>
            )}

            {/* Add Member Button (Visible to all, Admin PIN required to add) */}
            <button
              onClick={onOpenAddMember}
              className="bg-white text-orange-700 hover:bg-orange-50 active:scale-95 font-bold px-3.5 py-1.5 rounded-lg text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>{isGu ? '+ નવો સભ્ય ઉમેરો' : '+ Add Member'}</span>
            </button>

            {/* Admin Login / Lock Toggle */}
            {isAdmin ? (
              <button
                onClick={onLockAdmin}
                className="bg-emerald-950/70 hover:bg-emerald-900 text-emerald-200 font-bold px-3 py-1.5 rounded-lg text-xs border border-emerald-400/40 shadow-md transition flex items-center gap-1.5 cursor-pointer"
                title={isGu ? 'એડમિન સત્ર લૉક કરો' : 'Lock Admin Session'}
              >
                <Unlock className="w-3.5 h-3.5 text-emerald-300" />
                <span>{isGu ? 'એડમિન લૉક' : 'Lock Admin'}</span>
              </button>
            ) : (
              <button
                onClick={onOpenAdminLogin}
                className="bg-black/25 hover:bg-black/40 text-amber-100 font-semibold px-3 py-1.5 rounded-lg text-xs border border-white/20 shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                title={isGu ? 'એડમિન (મંથન કદમ) લોગિન' : 'Admin Login'}
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>{isGu ? 'એડમિન' : 'Admin'}</span>
              </button>
            )}

            {/* More Menu / Quick Export */}
            <div className="flex items-center gap-1 bg-black/15 p-1 rounded-lg border border-white/10">
              <button 
                onClick={onExportCsv}
                title={isGu ? 'Excel / CSV ડાઉનલોડ કરો' : 'Export Excel/CSV'}
                className="p-1 hover:bg-white/20 rounded text-orange-100 hover:text-white transition cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
              </button>
              <button 
                onClick={handlePrint}
                title={isGu ? 'પ્રિન્ટ કરો' : 'Print Statement'}
                className="p-1 hover:bg-white/20 rounded text-orange-100 hover:text-white transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button 
                onClick={onExportBackup}
                title={isGu ? 'બેકઅપ ફાઈલ ડાઉનલોડ (JSON)' : 'Download Backup'}
                className="p-1 hover:bg-white/20 rounded text-orange-100 hover:text-white transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <label 
                onClick={(e) => {
                  if (!isAdmin) {
                    e.preventDefault();
                    onOpenAdminLogin?.(isGu ? 'ફક્ત એડમિન જ બેકઅપ રિસ્ટોર કરી શકે છે.' : 'Only Admin can restore backup.');
                  }
                }}
                title={isGu ? 'બેકઅપ ફાઈલ રિસ્ટોર કરો' : 'Restore Backup'}
                className="p-1 hover:bg-white/20 rounded text-orange-100 hover:text-white transition cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={onImportBackup} 
                  className="hidden" 
                />
              </label>
            </div>

          </div>

        </div>
      </div>
    </header>
  );
};
