import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  User,
  Lock,
  Phone,
  ShieldCheck,
  Building2,
  AlertCircle,
  CheckCircle,
  MapPin,
  Globe,
  Eye,
  EyeOff,
  Check
} from 'lucide-react';
import { TRADE_CATEGORIES } from '../../data/initialData';
import ImageUploader from '../Common/ImageUploader';
import { handleImageError, DEFAULT_AVATAR_FALLBACK } from '../../utils/imageUtils';
import {
  COUNTRIES,
  getCountryByIso,
  getLocaleFallbackCountry,
  detectLocationGeo,
  validatePasswordStrength,
  hashPasswordClient
} from '../../utils/locationCountries';

// Active Google Apps Script Web App Deployment URL
const WEBHOOK_ENDPOINT = "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";
const LOCAL_AUTH_USERS_KEY = 'tc_local_auth_users_v1';

function getLocalAuthUsers() {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

function saveLocalAuthUser(userRecord, passwordHash) {
  try {
    const list = getLocalAuthUsers();
    const filtered = list.filter(
      u => u.fullPhone !== userRecord.fullPhone && u.phone !== userRecord.phone
    );
    filtered.unshift({ ...userRecord, passwordHash });
    localStorage.setItem(LOCAL_AUTH_USERS_KEY, JSON.stringify(filtered));
  } catch (_) {}
}

export default function AuthModal({ isOpen, onClose, user, onLogin, onLogout, tradeCategories }) {
  const initialCountry = getLocaleFallbackCountry();

  const [isRegister, setIsRegister] = useState(false);
  const [accountType, setAccountType] = useState('general'); // 'general' | 'business' | 'trade'
  const [name, setName] = useState('');
  const [countryIso, setCountryIso] = useState(initialCountry.iso);
  const [phone, setPhone] = useState('');
  const [cityState, setCityState] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tradeCategory, setTradeCategory] = useState('welder');
  const [businessName, setBusinessName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const countryManualRef = useRef(false);
  const cityStateManualRef = useRef(false);

  const selectedCountry = getCountryByIso(countryIso);
  const countryName = selectedCountry.name;
  const passwordStrength = validatePasswordStrength(password);

  // Autopopulate country code (and city/state when available) from user's location
  useEffect(() => {
    if (!isOpen || user) return;
    let active = true;
    setIsDetectingLocation(true);

    detectLocationGeo()
      .then((geo) => {
        if (!active || !geo) return;
        if (!countryManualRef.current && geo.countryIso) {
          setCountryIso(geo.countryIso);
        }
        if (!cityStateManualRef.current && geo.cityState) {
          setCityState((prev) => prev || geo.cityState);
        }
      })
      .finally(() => {
        if (active) setIsDetectingLocation(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, user]);

  if (!isOpen) return null;

  const categoriesList = tradeCategories && tradeCategories.length > 0 ? tradeCategories : TRADE_CATEGORIES;

  const resetForm = () => {
    setPassword('');
    setConfirmPassword('');
    setPhone('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrorMsg('');
  };

  const handleCountryChange = (e) => {
    countryManualRef.current = true;
    setCountryIso(e.target.value);
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (user) {
      onLogout();
      onClose();
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    const dialDigits = selectedCountry.dialCode.replace(/\D/g, '');
    const fullPhoneDigits = `${dialDigits}${cleanPhone}`;

    if (!cleanPhone || cleanPhone.length < 6 || cleanPhone.length > 15) {
      setErrorMsg(`Please enter a valid phone number (${selectedCountry.dialCode} ${selectedCountry.name}).`);
      return;
    }

    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    if (isRegister) {
      if (!name.trim()) {
        setErrorMsg('Full Name is required.');
        return;
      }

      if (accountType === 'business' && !businessName.trim()) {
        setErrorMsg('Business Name is required for Business Tier accounts.');
        return;
      }

      if (!cityState.trim()) {
        setErrorMsg('Please enter your City / State.');
        return;
      }

      if (!passwordStrength.isValid) {
        setErrorMsg('Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.');
        return;
      }

      if (password !== confirmPassword) {
        setErrorMsg('Password and Confirm Password do not match.');
        return;
      }
    }

    setLoading(true);

    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const cleanName = name.trim();
    const cleanCityState = cityState.trim();
    const passwordHash = await hashPasswordClient(password);

    const localUserSession = {
      id: `u-${now}`,
      name: cleanName,
      email: '',
      countryCode: selectedCountry.dialCode,
      countryIso: selectedCountry.iso,
      phone: cleanPhone,
      fullPhone: fullPhoneDigits,
      cityState: cleanCityState,
      country: countryName,
      location: `${cleanCityState}, ${countryName}`,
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

    if (isRegister) {
      const existingLocal = getLocalAuthUsers().find(
        u => u.fullPhone === fullPhoneDigits || u.phone === cleanPhone
      );
      if (existingLocal) {
        setErrorMsg('This phone number is already registered. Please sign in.');
        setLoading(false);
        return;
      }
    }

    const payload = isRegister
      ? {
        action: 'registeruser',
        name: cleanName,
        email: '',
        countryCode: selectedCountry.dialCode,
        countryIso: selectedCountry.iso,
        phone: cleanPhone,
        fullPhone: fullPhoneDigits,
        cityState: cleanCityState,
        country: countryName,
        password: password,
        userType: accountType,
        role: localUserSession.role,
        businessName: localUserSession.businessName,
        subscriptionExpiresAt: localUserSession.subscriptionExpiresAt,
        avatar: localUserSession.avatar
      }
      : {
        action: 'loginuser',
        countryCode: selectedCountry.dialCode,
        phone: cleanPhone,
        fullPhone: fullPhoneDigits,
        email: cleanPhone,
        password: password
      };

    try {
      const response = await fetch(WEBHOOK_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      let result = null;
      try {
        result = await response.json();
      } catch (_) {
        // Redirect or non-JSON response
      }

      if (result && result.success && result.user) {
        const loggedInUser = {
          ...result.user,
          countryCode: result.user.countryCode || selectedCountry.dialCode,
          country: result.user.country || countryName,
          cityState: result.user.cityState || cleanCityState,
          location: result.user.location || (
            result.user.cityState
              ? `${result.user.cityState}${result.user.country ? `, ${result.user.country}` : ''}`
              : ''
          )
        };
        if (isRegister) {
          saveLocalAuthUser(loggedInUser, passwordHash);
        }
        onLogin(loggedInUser);
        resetForm();
        onClose();
        return;
      }

      if (isRegister) {
        // Check if backend explicitly flagged a real duplicate phone error
        const errText = (result && result.error) ? String(result.error) : '';
        if (/already exists|already registered/i.test(errText)) {
          setErrorMsg(errText);
          return;
        }
        // Fallback/local registration persistence if older Apps Script rejects empty email or non-IN phone
        saveLocalAuthUser(localUserSession, passwordHash);
        onLogin(localUserSession);
        resetForm();
        onClose();
        return;
      }

      // Sign-in fallback against locally registered users
      const localMatch = getLocalAuthUsers().find(
        u => (u.fullPhone === fullPhoneDigits || u.phone === cleanPhone) && u.passwordHash === passwordHash
      );
      if (localMatch) {
        const { passwordHash: _ignored, ...safeLocalUser } = localMatch;
        onLogin(safeLocalUser);
        resetForm();
        onClose();
        return;
      }

      setErrorMsg((result && result.error) || 'Invalid phone number or password.');
    } catch (err) {
      console.error('Auth error:', err);
      if (isRegister) {
        saveLocalAuthUser(localUserSession, passwordHash);
        onLogin(localUserSession);
        resetForm();
        onClose();
      } else {
        const localMatch = getLocalAuthUsers().find(
          u => (u.fullPhone === fullPhoneDigits || u.phone === cleanPhone) && u.passwordHash === passwordHash
        );
        if (localMatch) {
          const { passwordHash: _ignored, ...safeLocalUser } = localMatch;
          onLogin(safeLocalUser);
          resetForm();
          onClose();
        } else {
          setErrorMsg('Authentication failed. Please check your phone number, password, and connection.');
        }
      }
    } finally {
      setLoading(false);
    }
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
            <span className={`inline-block text-xs font-extrabold px-3 py-1 rounded-full mb-2 ${user.userType === 'admin'
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              : user.userType === 'business'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
              }`}>
              {user.role}
            </span>
            {user.email && <p className="text-xs text-gray-400">{user.email}</p>}
            {user.phone && (
              <p className="text-xs text-cyan-300 mt-1 font-semibold flex items-center justify-center gap-1">
                <Phone className="w-3.5 h-3.5" />
                <span>{user.countryCode || '+91'} {user.phone}</span>
              </p>
            )}
            {(user.cityState || user.country) && (
              <p className="text-xs text-gray-400 mt-1 flex items-center justify-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                <span>{[user.cityState, user.country].filter(Boolean).join(', ')}</span>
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
                  {isRegister ? 'Create Your Vekyd Account' : 'Welcome Back'}
                </h2>
                <p className="text-xs text-gray-400">
                  {isRegister
                    ? 'Register with your full name, phone number, location & secure password'
                    : 'Sign in with your registered phone number and password'}
                </p>
              </div>
            </div>

            {/* Account Tier Selector for Registration */}
            {isRegister && (
              <div className="space-y-2 mb-5">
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
                    placeholder="Enter your full name"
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

              {/* Phone Number with Location-Autopopulated Country Code */}
              <div>
                <label className="label flex items-center justify-between">
                  <span>Phone Number *</span>
                  {isRegister && isDetectingLocation && (
                    <span className="text-[10px] text-cyan-400 font-normal">Detecting location...</span>
                  )}
                </label>

                <div className="flex gap-2">
                  <select
                    aria-label="Country Code"
                    value={countryIso}
                    onChange={handleCountryChange}
                    disabled={loading}
                    className="input-field w-36 shrink-0 bg-slate-900 text-white font-semibold border border-white/20 text-xs"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.iso} value={c.iso} className="bg-slate-900 text-white">
                        {c.dialCode} ({c.iso}) {c.name}
                      </option>
                    ))}
                  </select>

                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    <input
                      type="tel"
                      required
                      maxLength={15}
                      placeholder={countryIso === 'IN' ? '9876543210' : 'Enter phone number'}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.replace(/\D/g, ''));
                        setErrorMsg('');
                      }}
                      disabled={loading}
                      className="input-field pl-9"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">
                  {isRegister
                    ? `Used for signing in. Country code ${selectedCountry.dialCode} auto-detected from location.`
                    : 'Enter the phone number and password used during registration.'}
                </p>
              </div>

              {/* City/State & Auto-Populated Country */}
              {isRegister && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label">City / State *</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      <input
                        type="text"
                        required
                        placeholder="e.g., Nashik, Maharashtra"
                        value={cityState}
                        onChange={(e) => {
                          cityStateManualRef.current = true;
                          setCityState(e.target.value);
                        }}
                        disabled={loading}
                        className="input-field pl-9"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label flex items-center justify-between">
                      <span>Country *</span>
                      <span className="text-[10px] text-cyan-400 font-normal">From code</span>
                    </label>
                    <div className="relative">
                      <Globe className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cyan-400 pointer-events-none" />
                      <input
                        type="text"
                        readOnly
                        value={countryName}
                        className="input-field pl-9 bg-slate-950/70 text-cyan-200 font-semibold cursor-default"
                      />
                    </div>
                  </div>
                </div>
              )}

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

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="label mb-0">Password *</label>
                  {isRegister && password && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      passwordStrength.isValid
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : passwordStrength.score >= 3
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    }`}>
                      {passwordStrength.label}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="input-field pl-9 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Standard Password Security Checklist */}
                {isRegister && (
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
                    {[
                      { ok: passwordStrength.checks.minLength, text: '8+ characters' },
                      { ok: passwordStrength.checks.hasUpper, text: 'Uppercase (A-Z)' },
                      { ok: passwordStrength.checks.hasLower, text: 'Lowercase (a-z)' },
                      { ok: passwordStrength.checks.hasNumber, text: 'Number (0-9)' },
                      { ok: passwordStrength.checks.hasSpecial, text: 'Special (!@#$)' }
                    ].map((item) => (
                      <div
                        key={item.text}
                        className={`flex items-center gap-1 px-2 py-1 rounded-lg border ${
                          item.ok
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-white/5 border-white/10 text-gray-400'
                        }`}
                      >
                        <Check className={`w-3 h-3 shrink-0 ${item.ok ? 'text-emerald-400' : 'text-gray-500'}`} />
                        <span>{item.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Confirm Password Field */}
              {isRegister && (
                <div>
                  <label className="label">Confirm Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={loading}
                      className="input-field pl-9 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(prev => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {confirmPassword && (
                    <p className={`text-[11px] mt-1 font-semibold flex items-center gap-1 ${
                      password === confirmPassword ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {password === confirmPassword ? (
                        <>
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Passwords match</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Passwords do not match</span>
                        </>
                      )}
                    </p>
                  )}
                </div>
              )}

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
                    : 'Sign In with Phone & Password'}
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
                  <span>Site Owner / Admin Sign In (Google)</span>
                </button>
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
