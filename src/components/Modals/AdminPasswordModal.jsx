import React, { useState } from 'react';
import { X, Lock, ShieldCheck, AlertCircle } from 'lucide-react';

const WEBHOOK_ENDPOINT = "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

export default function AdminPasswordModal({ isOpen, onClose, onAdminSuccess }) {
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg('Please enter the admin password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const response = await fetch(WEBHOOK_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'verifyAdmin',
          password: password.trim(),
        }),
      });

      const result = await response.json();

      if (result.success) {
        const verifiedKey = password.trim();
        sessionStorage.setItem('vekyd_admin_key', verifiedKey);
        setPassword('');
        setErrorMsg('');
        onAdminSuccess(verifiedKey);
      } else {
        setErrorMsg('Incorrect Admin Password! Access denied.');
      }
    } catch (err) {
      console.error('Verification error:', err);
      setErrorMsg('Verification failed. Please check network connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setPassword('');
    setErrorMsg('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="glass-card w-full max-w-sm bg-slate-900 border border-amber-500/40 rounded-3xl p-6 relative shadow-2xl">

        {/* Close Button */}
        <button
          onClick={handleClose}
          disabled={loading}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Lock className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-extrabold text-white">Admin Master Authentication</h3>
          <p className="text-xs text-gray-400 mt-1">Enter site owner master password to unlock Admin Control Portal</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label text-xs">Admin Master Password</label>
            <input
              type="password"
              required
              autoFocus
              placeholder="Enter admin password..."
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMsg('');
              }}
              disabled={loading}
              className="input-field border-amber-500/40 text-amber-200"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="btn btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-warm text-xs px-5 font-bold shadow-lg shadow-rose-500/30 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Verifying...' : 'Authenticate Admin'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}