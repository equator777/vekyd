/**
 * Google Sheets Webhook Integration for Vekyd
 * Synchronizes user authentication, registrations, live user accounts, and deletions with Google Sheets.
 */

export const GOOGLE_SHEET_WEBHOOK_URL = 
  "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

/**
 * Fetches the master list of registered users directly from Google Sheets.
 * SECURED: Requires Admin Secret. General visitors cannot call this.
 * @param {string} [adminSecret]
 * @returns {Promise<Array<object>|null>}
 */
export async function fetchUsersFromGoogleSheets(adminSecret = '') {
  const token = adminSecret || sessionStorage.getItem('vekyd_admin_key') || '';
  if (!token) {
    console.warn('[Google Sheet Sync] Access blocked: Admin authentication token required to fetch registered users.');
    return null;
  }

  try {
    const res = await fetch(`${GOOGLE_SHEET_WEBHOOK_URL}?action=getusers&adminSecret=${encodeURIComponent(token)}`);
    const data = await res.json();
    if (data && data.success && Array.isArray(data.users)) {
      return data.users;
    }
  } catch (err) {
    try {
      const postRes = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'getusers', adminSecret: token })
      });
      const postData = await postRes.json();
      if (postData && postData.success && Array.isArray(postData.users)) {
        return postData.users;
      }
    } catch (_) {
      // Endpoint may have rejected unauthorized request or returned non-JSON
    }
  }
  return null;
}

/**
 * Sends a delete request to Google Sheets to remove the user row by email or phone.
 * SECURED: Requires Admin Secret.
 * @param {{ email?: string, phone?: string, id?: string, name?: string }} user
 * @param {string} [adminSecret]
 * @returns {Promise<boolean>}
 */
export async function deleteUserFromGoogleSheets(user, adminSecret = '') {
  const token = adminSecret || sessionStorage.getItem('vekyd_admin_key') || '';
  if (!token) {
    console.warn('[Google Sheet Sync] Access blocked: Admin authentication required to delete user.');
    return false;
  }

  if (!user || (!user.email && !user.phone)) {
    console.warn('[Google Sheet Sync] Cannot delete user: Missing email and phone.');
    return false;
  }

  try {
    const payload = {
      action: 'deleteuser',
      adminSecret: token,
      email: (user.email || '').trim().toLowerCase(),
      phone: (user.phone || '').trim(),
      id: user.id || '',
      name: user.name || ''
    };

    const response = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    let result = null;
    try {
      result = await response.json();
    } catch (_) {
      // Redirect or non-json response
    }

    console.log('[Google Sheet Sync] User delete response:', result);
    return result?.success ?? true;
  } catch (err) {
    console.error('[Google Sheet Sync] Failed to delete user from Google Sheets:', err);
    return false;
  }
}
