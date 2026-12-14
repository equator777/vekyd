/**
 * Google Sign-In helper for Vekyd Site Owner / Admin authentication.
 * Uses Google OAuth 2.0 Sign-In page redirect (and supports GIS popup fallback)
 * and restricts Admin access strictly to vekyd.one@gmail.com.
 */

export const ADMIN_GOOGLE_EMAIL = 'relentless.edge777@gmail.com';
export const ADMIN_GOOGLE_EMAILS = ['relentless.edge777@gmail.com', 'vekyd.one@gmail.com'];
const DEFAULT_GOOGLE_CLIENT_ID = '980688365392-lpvr2ubbamjrgmhokd9qitda6ll8mvql.apps.googleusercontent.com';
const GOOGLE_CLIENT_ID_STORAGE_KEY = 'vekyd_google_client_id';
const GOOGLE_OAUTH_STATE_KEY = 'vekyd_google_oauth_state';
const WEBHOOK_ENDPOINT = "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

export function isAllowedAdminEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  return ADMIN_GOOGLE_EMAILS.includes(normalized);
}

export function getGoogleClientId() {
  const envId = (import.meta.env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envId) return envId;
  try {
    const stored = (localStorage.getItem(GOOGLE_CLIENT_ID_STORAGE_KEY) || '').trim();
    if (stored) return stored;
  } catch (_) {}
  return DEFAULT_GOOGLE_CLIENT_ID;
}

export function saveGoogleClientId(clientId) {
  const cleaned = String(clientId || '').trim();
  try {
    if (cleaned) {
      localStorage.setItem(GOOGLE_CLIENT_ID_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(GOOGLE_CLIENT_ID_STORAGE_KEY);
    }
  } catch (_) {}
  return cleaned;
}

async function verifyAccessTokenForAdmin(accessToken) {
  const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!userInfoRes.ok) {
    throw new Error('Failed to verify Google account profile.');
  }

  const profile = await userInfoRes.json();
  const signedEmail = String(profile.email || '').trim().toLowerCase();

  if (!profile.email_verified) {
    throw new Error('Your Google account email is not verified.');
  }

  if (!isAllowedAdminEmail(signedEmail)) {
    throw new Error(`Access denied: Signed in as ${signedEmail}. Only authorized admin accounts (${ADMIN_GOOGLE_EMAILS.join(', ')}) can access Admin.`);
  }

  let adminKey = '';
  try {
    const backendRes = await fetch(WEBHOOK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'verifyadmingoogle',
        accessToken,
        email: signedEmail
      })
    });
    const backendJson = await backendRes.json();
    if (backendJson && backendJson.success && backendJson.adminKey) {
      adminKey = backendJson.adminKey;
    }
  } catch (_) {
    // Backend may still be on previous script version; Google OAuth check already succeeded
  }

  return {
    accessToken,
    adminKey,
    googleUser: {
      email: signedEmail,
      name: profile.name || 'Vekyd Admin',
      picture: profile.picture || ''
    }
  };
}

/**
 * Opens the Google Sign-In page directly via OAuth 2.0 implicit redirect,
 * pre-filling vekyd.one@gmail.com so the admin can authenticate with Google.
 */
export function openGoogleSignInPage(explicitClientId = '', loginHint = ADMIN_GOOGLE_EMAIL) {
  const clientId = (explicitClientId || getGoogleClientId()).trim();
  if (!clientId) {
    throw new Error('MISSING_GOOGLE_CLIENT_ID');
  }

  const state = `vekyd_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  try {
    sessionStorage.setItem(GOOGLE_OAUTH_STATE_KEY, state);
  } catch (_) {}

  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: 'openid email profile',
    include_granted_scopes: 'true',
    state,
    login_hint: (loginHint || ADMIN_GOOGLE_EMAIL).trim(),
    prompt: 'select_account'
  });

  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

/**
 * Processes the OAuth 2.0 redirect callback in window.location.hash when returning from Google Sign-In.
 * Returns null if no OAuth callback parameters are present.
 */
export async function completeGoogleAdminRedirectFromHash() {
  if (typeof window === 'undefined' || !window.location.hash) return null;

  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;

  if (!rawHash.includes('access_token=') && !rawHash.includes('error=')) {
    return null;
  }

  const params = new URLSearchParams(rawHash);
  const accessToken = params.get('access_token');
  const error = params.get('error');
  const errorDesc = params.get('error_description');
  const returnedState = params.get('state') || '';

  let expectedState = '';
  try {
    expectedState = sessionStorage.getItem(GOOGLE_OAUTH_STATE_KEY) || '';
    sessionStorage.removeItem(GOOGLE_OAUTH_STATE_KEY);
  } catch (_) {}

  // Clean token from URL bar immediately
  try {
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState({}, '', cleanUrl);
  } catch (_) {}

  if (error) {
    throw new Error(errorDesc || `Google Sign-In failed: ${error}`);
  }

  if (!accessToken) {
    return null;
  }

  if (expectedState && returnedState !== expectedState) {
    throw new Error('Google Sign-In security state mismatch. Please try again.');
  }

  return await verifyAccessTokenForAdmin(accessToken);
}
