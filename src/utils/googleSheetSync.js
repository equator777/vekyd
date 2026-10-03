/**
 * Google Sheets Webhook Integration for Vekyd
 * Synchronizes user authentication, registrations, and account deletions with Google Sheets.
 */

export const GOOGLE_SHEET_WEBHOOK_URL = 
  "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

/**
 * Sends a delete request to Google Sheets to remove the user row by email or phone.
 * @param {{ email?: string, phone?: string, id?: string, name?: string }} user
 * @returns {Promise<boolean>}
 */
export async function deleteUserFromGoogleSheets(user) {
  if (!user || (!user.email && !user.phone)) {
    console.warn('[Google Sheet Sync] Cannot delete user: Missing email and phone.');
    return false;
  }

  try {
    const payload = {
      action: 'deleteuser',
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
