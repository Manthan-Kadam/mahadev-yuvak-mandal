import React, { useState, useEffect } from 'react';
import { X, Lock, ShieldCheck, KeyRound, QrCode, Loader2, Info } from 'lucide-react';
import { verifyAdminPin } from '../utils/api';

export const AdminLoginModal = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onOpenUpiQr,
  reasonText = '',
  fallbackPin = '1020',
  lang = 'gu'
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError('');
      setVerifying(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isGu = lang === 'gu';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pin.trim()) {
      setError(isGu ? 'કૃપા કરીને એડમિન PIN દાખલ કરો.' : 'Please enter Admin PIN.');
      return;
    }

    setVerifying(true);
    setError('');
    try {
      const ok = await verifyAdminPin(pin, fallbackPin);
      if (ok) {
        onLoginSuccess();
        onClose();
      } else {
        setError(
          isGu
            ? '❌ ખોટો PIN! ફક્ત એડમિન (મંથન કદમ) જ મેસેજ મોકલી કે ફેરફાર કરી શકે છે.'
            : '❌ Incorrect PIN! Only Admin can send messages or edit records.'
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs"
      onClick={() => !verifying && onClose()}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-orange-900 to-amber-800 text-white p-4 sm:p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg leading-tight">
                {isGu ? 'એડમિન વેરિફિકેશન (Admin Only)' : 'Admin Verification'}
              </h3>
              <p className="text-amber-200/90 text-xs mt-0.5">
                {isGu ? 'ફક્ત મંથન કદમ / ખજાનચી માટે સુરક્ષિત લોગિન' : 'Protected access for Mandal Admin'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={verifying}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {reasonText && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-orange-950 leading-relaxed font-medium">
                <Info className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                <span>{reasonText}</span>
              </div>
              {onOpenUpiQr && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUpiQr();
                  }}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 px-3 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{isGu ? '💳 ફાળો ભરવા UPI / QR જુઓ' : 'View UPI / QR to Pay'}</span>
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                <KeyRound className="w-3.5 h-3.5 text-orange-600" />
                <span>{isGu ? 'એડમિન PIN દાખલ કરો:' : 'Enter Admin PIN:'}</span>
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError('');
                }}
                placeholder="••••"
                autoFocus
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              {error && <p className="text-xs text-rose-600 font-semibold mt-1.5">{error}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={verifying}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
              >
                {isGu ? 'બંધ કરો' : 'Close'}
              </button>
              <button
                type="submit"
                disabled={verifying}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 transition flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-60"
              >
                {verifying ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{isGu ? 'તપાસી રહ્યા છીએ...' : 'Verifying...'}</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isGu ? 'એડમિન અનલોક કરો' : 'Unlock Admin'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
