/**
 * Google Sign-In helper for Vekyd Site Owner / Admin authentication.
 * Restricts Google Sign-In admin access strictly to vekyd.one@gmail.com.
 */

export const ADMIN_GOOGLE_EMAIL = 'vekyd.one@gmail.com';
const GOOGLE_CLIENT_ID_STORAGE_KEY = 'vekyd_google_client_id';
const WEBHOOK_ENDPOINT = "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

export function getGoogleClientId() {
  const envId = (import.meta.env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envId) return envId;
  try {
    return (localStorage.getItem(GOOGLE_CLIENT_ID_STORAGE_KEY) || '').trim();
  } catch (_) {
    return '';
  }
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

export function loadGoogleIdentityScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google);
      return;
    }

    const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
    const startWait = Date.now();

    const poll = () => {
      if (window.google?.accounts?.oauth2) {
        resolve(window.google);
        return;
      }
      if (Date.now() - startWait > 10000) {
        reject(new Error('Google Sign-In library failed to load. Please check your network or disable script blockers.'));
        return;
      }
      setTimeout(poll, 120);
    };

    if (existing) {
      poll();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = poll;
    script.onerror = () => reject(new Error('Could not load Google Sign-In script (accounts.google.com).'));
    document.head.appendChild(script);
  });
}

/**
 * Opens Google Sign-In popup via Google Identity Services OAuth2,
 * verifies the signed-in Google account email is vekyd.one@gmail.com,
 * and returns { accessToken, adminKey, googleUser }.
 */
export async function authenticateAdminWithGoogle(explicitClientId = '') {
  const clientId = (explicitClientId || getGoogleClientId()).trim();
  if (!clientId) {
    throw new Error('MISSING_GOOGLE_CLIENT_ID');
  }

  const google = await loadGoogleIdentityScript();

  const tokenResponse = await new Promise((resolve, reject) => {
    let settled = false;
    try {
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        hint: ADMIN_GOOGLE_EMAIL,
        prompt: 'select_account',
        callback: (resp) => {
          if (settled) return;
          settled = true;
          if (!resp || resp.error || !resp.access_token) {
            reject(new Error(resp?.error_description || resp?.error || 'Google Sign-In was cancelled or failed.'));
            return;
          }
          resolve(resp);
        },
        error_callback: (err) => {
          if (settled) return;
          settled = true;
          const msg = err?.type === 'popup_closed'
            ? 'Google Sign-In popup was closed before completing authentication.'
            : err?.type === 'popup_failed_to_open'
              ? 'Google Sign-In popup was blocked by your browser. Please allow popups for this site.'
              : (err?.message || 'Google Sign-In failed.');
          reject(new Error(msg));
        }
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      if (!settled) {
        settled = true;
        reject(err);
      }
    }
  });

  // Fetch verified Google user profile
  const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenResponse.access_token}`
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

  if (signedEmail !== ADMIN_GOOGLE_EMAIL.toLowerCase()) {
    throw new Error(`Access denied: Signed in as ${signedEmail}. Only ${ADMIN_GOOGLE_EMAIL} is authorized for Admin access.`);
  }

  // Optionally exchange/verify token with Google Apps Script backend for sheet operations
  let adminKey = '';
  try {
    const backendRes = await fetch(WEBHOOK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'verifyadmingoogle',
        accessToken: tokenResponse.access_token,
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
    accessToken: tokenResponse.access_token,
    adminKey,
    googleUser: {
      email: signedEmail,
      name: profile.name || 'Vekyd Admin',
      picture: profile.picture || ''
    }
  };
}
