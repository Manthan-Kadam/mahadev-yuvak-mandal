import React, { useState, useEffect } from 'react';
import { X, Trash2, Archive, AlertTriangle, ShieldAlert, Lock, Loader2 } from 'lucide-react';
import { verifyAdminPin } from '../utils/api';

export const DeleteConfirmModal = ({
  isOpen,
  onClose,
  mode = 'single', // 'single' | 'clear'
  member = null,
  totalPaid = 0,
  totalMembersCount = 0,
  adminPin = '1020',
  isProcessing = false,
  onConfirmSingleDelete,
  onConfirmClearAll,
  lang = 'gu'
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPinInput('');
      setPinError('');
    }
  }, [isOpen, mode, member?.id]);

  if (!isOpen) return null;

  const isGu = lang === 'gu';

  const handleConfirm = async () => {
    if (mode === 'clear') {
      const ok = await verifyAdminPin(pinInput, adminPin || '1020');
      if (!ok) {
        setPinError(
          isGu
            ? '❌ ખોટો PIN! ફક્ત એડમિન (મંથન કદમ) જ આખી યાદી સાફ કરી શકે છે.'
            : '❌ Incorrect PIN! Only Admin can clear the list.'
        );
        return;
      }
      onConfirmClearAll();
    } else if (member) {
      onConfirmSingleDelete(member);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
      onClick={() => !isProcessing && onClose()}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`p-4 sm:p-5 text-white flex items-center justify-between ${
            mode === 'single' && totalPaid > 0
              ? 'bg-gradient-to-r from-amber-600 to-orange-700'
              : 'bg-gradient-to-r from-rose-600 to-red-700'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center flex-shrink-0">
              {mode === 'single' && totalPaid > 0 ? (
                <Archive className="w-5 h-5 text-white" />
              ) : (
                <Trash2 className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg leading-tight">
                {mode === 'clear'
                  ? isGu
                    ? 'બધા સભ્યોની યાદી સાફ કરો'
                    : 'Clear All Members'
                  : isGu
                    ? 'સભ્યને ડિલીટ કરો'
                    : 'Delete Member'}
              </h3>
              <p className="text-white/80 text-xs mt-0.5">
                {mode === 'clear'
                  ? isGu
                    ? `કુલ ${totalMembersCount} સભ્યો માટે એડમિન મંજૂરી`
                    : `Admin confirmation for ${totalMembersCount} members`
                  : member?.name}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isProcessing}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {mode === 'single' && member && (
            <>
              {totalPaid > 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-amber-950 font-semibold leading-snug">
                      {isGu
                        ? `${member.name} દ્વારા અત્યાર સુધી કુલ ₹${totalPaid.toLocaleString('en-IN')} નો ફાળો જમા થયેલ છે.`
                        : `${member.name} has paid a total of ₹${totalPaid.toLocaleString('en-IN')}.`}
                    </div>
                  </div>
                  <p className="text-xs text-amber-800 pl-7 leading-relaxed">
                    {isGu
                      ? `એમનો ₹${totalPaid.toLocaleString('en-IN')} નો તમામ હિસાબ "આર્કાઇવ" માં સુરક્ષિત સચવાઈ જશે અને જરૂર પડે ગમે ત્યારે રિસ્ટોર કરી શકાશે.`
                      : `Their ₹${totalPaid.toLocaleString('en-IN')} payment record will be safely preserved in Archive and can be restored anytime.`}
                  </p>
                </div>
              ) : (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-rose-950 font-semibold leading-snug">
                      {isGu
                        ? `શું તમે ખરેખર ${member.name} ને સભ્યોની યાદીમાંથી કાઢી નાખવા માંગો છો?`
                        : `Are you sure you want to delete ${member.name}?`}
                    </div>
                  </div>
                  <p className="text-xs text-rose-800 pl-7 leading-relaxed">
                    {isGu
                      ? 'આ સભ્ય દ્વારા કોઈપણ ફાળો (₹0) જમા થયેલ નથી, તેથી એમનો ડેટા આર્કાઇવમાં સંગ્રહ કર્યા વિના કાયમ માટે હટાવી દેવામાં આવશે.'
                      : 'No funds were paid (₹0), so this member will be permanently deleted without archiving.'}
                  </p>
                </div>
              )}

              {member.phone && (
                <div className="text-xs text-slate-500 bg-slate-50 rounded-xl px-3 py-2 border border-slate-200 flex items-center justify-between">
                  <span>{isGu ? 'મોબાઇલ નંબર:' : 'Phone:'}</span>
                  <span className="font-bold text-slate-700">📞 {member.phone}</span>
                </div>
              )}
            </>
          )}

          {mode === 'clear' && (
            <div className="space-y-3">
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs text-rose-900 leading-relaxed">
                {isGu
                  ? 'શું તમે ખરેખર હાલના તમામ સભ્યો હટાવીને નવા સભ્યો ઉમેરવા માંગો છો? (જે સભ્યોએ ફાળો ચૂકવ્યો હશે તેમનો હિસાબ સુરક્ષિત આર્કાઇવમાં સચવાઈ જશે.)'
                  : 'Clear all members from the list? (Members with paid records will be safely archived.)'}
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                  <Lock className="w-3.5 h-3.5 text-orange-600" />
                  <span>{isGu ? 'એડમિન PIN દાખલ કરો (મંથન કદમ):' : 'Enter Admin PIN:'}</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isProcessing) handleConfirm();
                  }}
                  placeholder="****"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  autoFocus
                />
                {pinError && <p className="text-xs text-rose-600 font-semibold mt-1.5">{pinError}</p>}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer disabled:opacity-50"
            >
              {isGu ? 'રદ કરો' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isProcessing}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                mode === 'single' && totalPaid > 0
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isGu ? 'ડિલીટ થઈ રહ્યું છે...' : 'Deleting...'}</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {mode === 'clear'
                      ? isGu
                        ? 'હા, યાદી સાફ કરો'
                        : 'Yes, Clear All'
                      : isGu
                        ? 'હા, ડિલીટ કરો'
                        : 'Yes, Delete'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
