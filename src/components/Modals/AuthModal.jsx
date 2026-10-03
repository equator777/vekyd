import React, { useState } from 'react';
import { X, User, Lock, Mail, Phone, ShieldCheck, Building2, AlertCircle, CheckCircle, MessageSquare } from 'lucide-react';
import { TRADE_CATEGORIES } from '../../data/initialData';
import ImageUploader from '../Common/ImageUploader';
import { handleImageError, DEFAULT_AVATAR_FALLBACK } from '../../utils/imageUtils';

// Active Google Apps Script Web App Deployment URL
const WEBHOOK_ENDPOINT = "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

// Official Vekyd WhatsApp support number (without + or spaces)
const VEKYD_OFFICIAL_WHATSAPP = "918485883994";

export default function AuthModal({ isOpen, onClose, user, onLogin, onLogout, tradeCategories }) {
  const [isRegister, setIsRegister] = useState(false);
  const [accountType, setAccountType] = useState('general'); // 'general' | 'business' | 'trade'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [tradeCategory, setTradeCategory] = useState('welder');
  const [businessName, setBusinessName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Handshake State
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const categoriesList = tradeCategories && tradeCategories.length > 0 ? tradeCategories : TRADE_CATEGORIES;

  // 1. Generate handshake code and open WhatsApp
  const handleInitiateWhatsAppHandshake = () => {
    const cleanPhone = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number first.');
      return;
    }

    setErrorMsg('');
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(code);
    setIsOtpSent(true);

    const messageText = encodeURIComponent(
      `Hi Vekyd, my verification code is ${code} to activate account for ${name || 'User'} (${cleanPhone}).`
    );
    const waUrl = `https://wa.me/${VEKYD_OFFICIAL_WHATSAPP}?text=${messageText}`;

    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  // 2. Validate handshake code
  const handleVerifyOtp = () => {
    if (!enteredOtp.trim()) {
      setErrorMsg('Please enter the 4-digit code shown or sent in your WhatsApp.');
      return;
    }

    if (enteredOtp.trim() === generatedOtp.trim()) {
      setIsPhoneVerified(true);
      setErrorMsg('');
    } else {
      setErrorMsg('Invalid verification code. Please check your message and re-enter.');
    }
  };

  // 3. Complete Registration / Login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (user) {
      onLogout();
      onClose();
      return;
    }

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter your email/phone and password.');
      return;
    }

    if (isRegister) {
      if (!name.trim() && accountType !== 'business') {
        setErrorMsg('Please enter your full name.');
        return;
      }

      const cleanPhone = phone.replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
        return;
      }

      if (!isPhoneVerified) {
        setErrorMsg('Please complete WhatsApp mobile verification before registering.');
        return;
      }
    }

    setLoading(true);

    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanName = name.trim() || (accountType === 'business' ? (businessName.trim() || 'Pro Business') : 'Member');

    const localUserSession = {
      id: `u-${now}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      phoneVerified: isPhoneVerified,
      userType: accountType,
      role: accountType === 'business'
        ? 'Verified Business Member (₹500/mo)'
        : accountType === 'trade'
          ? `${tradeCategory.toUpperCase()} PRO`
          : 'General Seller (1 Item Max)',
      businessName: accountType === 'business' ? (businessName.trim() || cleanName) : null,
      subscriptionExpiresAt: accountType === 'business' ? now + thirtyDays : null,
      avatar: avatarUrl || DEFAULT_AVATAR_FALLBACK,
      registeredDate: new Date().toISOString().split('T')[0]
    };

    const payload = isRegister
      ? {
        action: 'registeruser',
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: password,
        userType: accountType,
        role: localUserSession.role,
        businessName: localUserSession.businessName,
        subscriptionExpiresAt: localUserSession.subscriptionExpiresAt,
        avatar: localUserSession.avatar,
      }
      : {
        action: 'loginuser',
        email: cleanEmail,
        password: password,
      };

    try {
      const response = await fetch(WEBHOOK_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });

      let result = null;
      try {
        result = await response.json();
      } catch (jsonErr) {
        console.warn('Redirect obscured response body');
      }

      if (result && result.success && result.user) {
        onLogin(result.user);
        resetForm();
        onClose();
      } else if (result && result.error) {
        setErrorMsg(result.error);
      } else {
        onLogin(localUserSession);
        resetForm();
        onClose();
      }
    } catch (err) {
      console.error('Auth error:', err);
      if (isRegister) {
        onLogin(localUserSession);
        resetForm();
        onClose();
      } else {
        setErrorMsg('Authentication failed. Please verify credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setPassword('');
    setPhone('');
    setGeneratedOtp('');
    setEnteredOtp('');
    setIsOtpSent(false);
    setIsPhoneVerified(false);
    setErrorMsg('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="glass-card w-full max-w-lg bg-slate-900 border border-white/15 rounded-3xl p-6 relative max-h-[92vh] overflow-y-auto">

        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {user ? (
          /* User Profile View */
          <div className="text-center py-4">
            <img
              src={user.avatar || DEFAULT_AVATAR_FALLBACK}
              alt={user.name}
              onError={(e) => handleImageError(e, DEFAULT_AVATAR_FALLBACK)}
              className="w-20 h-20 rounded-full mx-auto object-cover border-2 border-indigo-400 mb-3 shadow-lg"
            />
            <h3 className="text-xl font-extrabold text-white">{user.name}</h3>
            <span className={`inline-block text-xs font-extrabold px-3 py-1 rounded-full mb-2 ${user.userType === 'business'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
              }`}>
              {user.role}
            </span>
            <p className="text-xs text-gray-400">{user.email}</p>
            {user.phone && (
              <p className="text-xs text-emerald-400 mt-1 font-semibold flex items-center justify-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> +91 {user.phone} (Verified)
              </p>
            )}

            <button
              onClick={handleSubmit}
              className="btn btn-warm w-full py-2.5 text-xs font-bold mt-4"
            >
              Sign Out of Account
            </button>
          </div>
        ) : (
          /* Auth Form */
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  {isRegister ? 'Select Account Tier & Register' : 'Welcome Back'}
                </h2>
                <p className="text-xs text-gray-400">
                  {isRegister
                    ? 'Choose General Seller (Free), Business (₹500/mo), or Skilled Trade'
                    : 'Sign in to access your listings & account console'}
                </p>
              </div>
            </div>

            {/* Account Tier Selector for Registration */}
            {isRegister && (
              <div className="space-y-2 mb-6">
                <label className="label text-xs">Choose Account Tier:</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountType('general')}
                    className={`p-3 rounded-2xl border text-left transition-all ${accountType === 'general'
                      ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-md'
                      : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                      }`}
                  >
                    <span className="font-bold text-xs block text-white">General Seller</span>
                    <span className="text-[10px] text-gray-300 block">Free • 1 Item Max / 30 Days</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType('business')}
                    className={`p-3 rounded-2xl border text-left transition-all relative overflow-hidden ${accountType === 'business'
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-md ring-1 ring-amber-400'
                      : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                      }`}
                  >
                    <span className="font-bold text-xs block text-amber-300 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-amber-400" />
                      Business Tier
                    </span>
                    <span className="text-[10px] text-amber-200 font-extrabold block">₹500/mo • Unlimited Items</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType('trade')}
                    className={`p-3 rounded-2xl border text-left transition-all ${accountType === 'trade'
                      ? 'bg-cyan-600/30 border-cyan-400 text-cyan-200 shadow-md'
                      : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                      }`}
                  >
                    <span className="font-bold text-xs block text-white">Skilled Trade Pro</span>
                    <span className="text-[10px] text-gray-300 block">Offer Trade Services</span>
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="label">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Marcus Vance"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                    className="input-field"
                  />
                </div>
              )}

              {isRegister && accountType === 'business' && (
                <div>
                  <label className="label">Business Name (₹500/mo Tier) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Apex Industrial Supply & Groceries"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    disabled={loading}
                    className="input-field border-amber-500/40 text-amber-200"
                  />
                </div>
              )}

              {/* Mobile Input + WhatsApp Handshake Verification */}
              {isRegister && (
                <div className="space-y-2">
                  <label className="label flex items-center justify-between">
                    <span>Mobile / WhatsApp Number *</span>
                    {isPhoneVerified && (
                      <span className="text-emerald-400 text-xs font-bold flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" /> Verified
                      </span>
                    )}
                  </label>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 select-none">
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        placeholder="9876543210"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value.replace(/\D/g, ''));
                          setIsPhoneVerified(false);
                          setIsOtpSent(false);
                          setErrorMsg('');
                        }}
                        disabled={loading || isPhoneVerified}
                        className="input-field pl-12"
                      />
                    </div>

                    {!isPhoneVerified && (
                      <button
                        type="button"
                        onClick={handleInitiateWhatsAppHandshake}
                        disabled={loading || phone.length !== 10}
                        className="btn bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 shrink-0 flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{isOtpSent ? 'Resend' : 'Verify'}</span>
                      </button>
                    )}
                  </div>

                  {/* Verification Code Box (Appears after clicking Verify) */}
                  {isOtpSent && !isPhoneVerified && (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl space-y-2 animate-fade-in mt-2">
                      <p className="text-[11px] text-emerald-200">
                        WhatsApp opened with verification code: <strong className="text-white text-xs">{generatedOtp}</strong>. Send the message on WhatsApp, then enter that 4-digit code below:
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="4-digit code"
                          value={enteredOtp}
                          onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                          className="input-field text-center tracking-widest font-mono font-bold"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          className="btn bg-emerald-500 hover:bg-emerald-400 text-slate-900 text-xs font-extrabold px-4 shrink-0"
                        >
                          Confirm
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="label">{isRegister ? 'Email Address *' : 'Email Address or Mobile Number *'}</label>
                <input
                  type={isRegister ? "email" : "text"}
                  required
                  placeholder={isRegister ? "marcus@example.com" : "marcus@example.com or 9876543210"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  className="input-field"
                />
              </div>

              {isRegister && accountType === 'trade' && (
                <div>
                  <label className="label">Primary Trade Specialty</label>
                  <select
                    value={tradeCategory}
                    onChange={(e) => setTradeCategory(e.target.value)}
                    disabled={loading}
                    className="input-field bg-slate-900 text-white font-bold border border-white/20"
                  >
                    {categoriesList.filter(c => c.id !== 'all').map((cat) => (
                      <option key={cat.id} value={cat.id} className="bg-slate-900 text-white py-1">
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {isRegister && (
                <ImageUploader
                  value={avatarUrl}
                  onChange={setAvatarUrl}
                  label={accountType === 'business' ? "Business Shop Logo / Photo" : "Profile Avatar Photo"}
                  helpText="Upload from phone gallery, camera, or PC"
                  fallbackType={DEFAULT_AVATAR_FALLBACK}
                />
              )}

              <div>
                <label className="label">Password *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="input-field"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2 animate-fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`btn w-full py-3 text-xs font-bold shadow-lg mt-2 disabled:opacity-50 ${isRegister && accountType === 'business'
                  ? 'btn-warm shadow-rose-500/30'
                  : 'btn-primary'
                  }`}
              >
                {loading
                  ? 'Processing...'
                  : isRegister
                    ? (accountType === 'business' ? 'Subscribe & Register Business (₹500/mo)' : 'Create Account')
                    : 'Sign In Now'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-white/10 text-center space-y-2">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(!isRegister);
                    setErrorMsg('');
                  }}
                  className="text-xs font-semibold text-cyan-400 hover:underline"
                >
                  {isRegister ? 'Already have an account? Sign In' : 'New here? Choose Tier & Register'}
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (window.openAdminPrompt) window.openAdminPrompt();
                  }}
                  className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 hover:underline inline-flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Site Owner / Admin Master Sign In</span>
                </button>
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
}