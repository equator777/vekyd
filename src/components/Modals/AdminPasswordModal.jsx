import React, { useState, useEffect } from 'react';
import { X, Lock, ShieldCheck, AlertCircle, KeyRound, Mail, ExternalLink } from 'lucide-react';
import {
  ADMIN_GOOGLE_EMAIL,
  getGoogleClientId,
  saveGoogleClientId,
  openGoogleSignInPage
} from '../../utils/googleAdminAuth';

const WEBHOOK_ENDPOINT = "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

function GoogleLogoIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function AdminPasswordModal({ isOpen, onClose, onAdminSuccess, initialError = '' }) {
  const [adminEmail, setAdminEmail] = useState(ADMIN_GOOGLE_EMAIL);
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const [clientIdInput, setClientIdInput] = useState(() => getGoogleClientId());
  const [showClientIdSetup, setShowClientIdSetup] = useState(false);

  useEffect(() => {
    if (initialError) {
      setErrorMsg(initialError);
    }
  }, [initialError]);

  if (!isOpen) return null;

  const handleGoogleLogin = (overrideClientId = '') => {
    setErrorMsg('');
    const normalizedEmail = adminEmail.trim().toLowerCase();
    if (normalizedEmail !== ADMIN_GOOGLE_EMAIL.toLowerCase()) {
      setErrorMsg(`Only the authorized admin Google account (${ADMIN_GOOGLE_EMAIL}) can sign in.`);
      return;
    }

    const activeClientId = (overrideClientId || clientIdInput || getGoogleClientId()).trim();
    if (!activeClientId) {
      setShowClientIdSetup(true);
      setErrorMsg('Google OAuth Web Client ID is not configured yet. Paste it below once to open Google Sign-In.');
      return;
    }

    setLoading(true);
    try {
      openGoogleSignInPage(activeClientId, ADMIN_GOOGLE_EMAIL);
    } catch (err) {
      setLoading(false);
      if (err?.message === 'MISSING_GOOGLE_CLIENT_ID') {
        setShowClientIdSetup(true);
        setErrorMsg('Please enter your Google OAuth Web Client ID to open Google Sign-In.');
      } else {
        setErrorMsg(err?.message || 'Could not open Google Sign-In page.');
      }
    }
  };

  const handleSaveClientIdAndSignIn = (e) => {
    e.preventDefault();
    const cleaned = saveGoogleClientId(clientIdInput);
    if (!cleaned || !cleaned.includes('.apps.googleusercontent.com')) {
      setErrorMsg('Please enter a valid Google OAuth Web Client ID (ending in .apps.googleusercontent.com).');
      return;
    }
    setShowClientIdSetup(false);
    handleGoogleLogin(cleaned);
  };

  const handlePasswordSubmit = async (e) => {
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
        onAdminSuccess({
          verifiedKey,
          googleToken: '',
          googleUser: null
        });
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

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://vekyd.netlify.app';
  const currentRedirectUri = typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : 'https://vekyd.netlify.app/';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="glass-card w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-3xl p-6 relative shadow-2xl max-h-[92vh] overflow-y-auto">

        {/* Close Button */}
        <button
          onClick={handleClose}
          disabled={loading}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto mb-3 shadow-lg">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-extrabold text-white">Admin Sign In</h3>
          <p className="text-xs text-gray-400 mt-1">
            Sign in with your Google account to unlock the Vekyd Admin Portal
          </p>
        </div>

        {/* Admin Google Email + Continue with Google */}
        <div className="space-y-3">
          <div>
            <label className="label text-xs">Admin Google Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-amber-400 pointer-events-none" />
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => {
                  setAdminEmail(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={ADMIN_GOOGLE_EMAIL}
                disabled={loading}
                className="input-field pl-9 text-xs font-semibold text-amber-200 border-amber-500/30"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleGoogleLogin()}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gray-100 text-slate-900 font-bold text-xs shadow-lg flex items-center justify-center gap-2.5 transition-all disabled:opacity-50"
          >
            <GoogleLogoIcon />
            <span>{loading ? 'Redirecting to Google Sign-In...' : 'Continue with Google'}</span>
          </button>

          <p className="text-[11px] text-center text-gray-400">
            Opens the Google Sign-In page for <strong className="text-amber-300">{ADMIN_GOOGLE_EMAIL}</strong>.
          </p>
        </div>

        {/* Inline Google OAuth Client ID Setup (shown only if Client ID isn't configured yet) */}
        {showClientIdSetup && (
          <form onSubmit={handleSaveClientIdAndSignIn} className="mt-4 p-3.5 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-2.5 animate-fade-in">
            <div className="text-[11px] text-cyan-200 leading-relaxed space-y-1">
              <div className="flex items-center justify-between">
                <p className="font-bold text-white">One-Time Google Sign-In Setup</p>
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 hover:underline inline-flex items-center gap-1 text-[10px]"
                >
                  <span>Google Cloud Console</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-gray-400">
                Google requires a Web Client ID with Authorized JS origin <code className="text-cyan-300">{currentOrigin}</code> and Redirect URI <code className="text-cyan-300">{currentRedirectUri}</code> (or set <code className="text-cyan-300">VITE_GOOGLE_CLIENT_ID</code> in Netlify).
              </p>
            </div>
            <input
              type="text"
              placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
              value={clientIdInput}
              onChange={(e) => setClientIdInput(e.target.value)}
              className="input-field text-xs bg-slate-900 border-cyan-500/40"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full py-2 text-xs font-bold"
            >
              Save &amp; Open Google Sign-In
            </button>
          </form>
        )}

        {/* Secondary Master Password Fallback */}
        {showPasswordForm && (
          <form onSubmit={handlePasswordSubmit} className="mt-4 pt-4 border-t border-white/10 space-y-3 animate-fade-in">
            <div>
              <label className="label text-xs flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Admin Master Password</span>
              </label>
              <input
                type="password"
                required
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

            <button
              type="submit"
              disabled={loading}
              className="btn btn-warm w-full text-xs py-2.5 font-bold shadow-lg shadow-rose-500/30 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Verifying...' : 'Authenticate with Password'}</span>
            </button>
          </form>
        )}

        {errorMsg && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setShowPasswordForm(prev => !prev);
              setErrorMsg('');
            }}
            className="text-[11px] text-gray-400 hover:text-amber-300 inline-flex items-center gap-1 transition-colors"
          >
            <KeyRound className="w-3 h-3" />
            <span>{showPasswordForm ? 'Hide Password Fallback' : 'Master Password Fallback'}</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="btn btn-secondary text-xs"
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
}
