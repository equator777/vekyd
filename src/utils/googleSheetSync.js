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
export async function fetchUsersFromGoogleSheets(adminSecret = '', googleToken = '') {
  const token = adminSecret || sessionStorage.getItem('vekyd_admin_key') || '';
  const gToken = googleToken || sessionStorage.getItem('vekyd_admin_google_token') || '';
  if (!token && !gToken) {
    console.warn('[Google Sheet Sync] Access blocked: Admin authentication token required to fetch registered users.');
    return null;
  }

  try {
    const params = new URLSearchParams({ action: 'getusers' });
    if (token) params.set('adminSecret', token);
    if (gToken) params.set('googleAccessToken', gToken);
    const res = await fetch(`${GOOGLE_SHEET_WEBHOOK_URL}?${params.toString()}`);
    const data = await res.json();
    if (data && data.success && Array.isArray(data.users)) {
      return data.users;
    }
    if (data && data.success === false && /unauthorized/i.test(data.error || '')) {
      const err = new Error(data.error);
      err.code = 'UNAUTHORIZED';
      throw err;
    }
  } catch (err) {
    if (err?.code === 'UNAUTHORIZED') throw err;
    try {
      const postRes = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'getusers', adminSecret: token, googleAccessToken: gToken })
      });
      const postData = await postRes.json();
      if (postData && postData.success && Array.isArray(postData.users)) {
        return postData.users;
      }
      if (postData && postData.success === false && /unauthorized/i.test(postData.error || '')) {
        const authErr = new Error(postData.error);
        authErr.code = 'UNAUTHORIZED';
        throw authErr;
      }
    } catch (innerErr) {
      if (innerErr?.code === 'UNAUTHORIZED') throw innerErr;
    }
  }
  return null;
}

/**
 * Sends a delete request to Google Sheets to remove the user row by email or phone.
 * SECURED: Requires Admin Secret or verified Admin Google token.
 * @param {{ email?: string, phone?: string, id?: string, name?: string }} user
 * @param {string} [adminSecret]
 * @param {string} [googleToken]
 * @returns {Promise<boolean>}
 */
export async function deleteUserFromGoogleSheets(user, adminSecret = '', googleToken = '') {
  const token = adminSecret || sessionStorage.getItem('vekyd_admin_key') || '';
  const gToken = googleToken || sessionStorage.getItem('vekyd_admin_google_token') || '';
  if (!token && !gToken) {
    console.warn('[Google Sheet Sync] Access blocked: Admin authentication required to delete user.');
    return false;
  }

  if (!user || (!user.email && !user.phone && !user.id)) {
    console.warn('[Google Sheet Sync] Cannot delete user: Missing email, phone, and id.');
    return false;
  }

  try {
    const payload = {
      action: 'deleteuser',
      adminSecret: token,
      googleAccessToken: gToken,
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

/**
 * Fetches the master list of active products from Google Sheets.
 * PUBLIC: Any visitor/device can query this.
 * @returns {Promise<Array<object>|null>}
 */
export async function fetchProductsFromGoogleSheets() {
  try {
    const res = await fetch(`${GOOGLE_SHEET_WEBHOOK_URL}?action=getproducts`);
    const data = await res.json();
    if (data && data.success && Array.isArray(data.products)) {
      return data.products;
    }
  } catch (err) {
    try {
      const postRes = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'getproducts' })
      });
      const postData = await postRes.json();
      if (postData && postData.success && Array.isArray(postData.products)) {
        return postData.products;
      }
    } catch (_) {}
  }
  return null;
}

/**
 * Saves a single product (create or update) to Google Sheets.
 * @param {object} product
 * @returns {Promise<boolean>}
 */
export async function saveProductToGoogleSheets(product) {
  if (!product || !product.title) return false;
  try {
    const response = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'saveproduct',
        product: product
      })
    });
    const result = await response.json();
    return result?.success ?? true;
  } catch (err) {
    console.warn('[Google Sheet Sync] Failed to save product to Google Sheet:', err);
    return false;
  }
}

/**
 * Deletes a product by ID from Google Sheets.
 * @param {string} productId
 * @returns {Promise<boolean>}
 */
export async function deleteProductFromGoogleSheets(productId) {
  if (!productId) return false;
  try {
    const response = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'deleteproduct',
        id: productId
      })
    });
    const result = await response.json();
    return result?.success ?? true;
  } catch (err) {
    console.warn('[Google Sheet Sync] Failed to delete product from Google Sheet:', err);
    return false;
  }
}

/**
 * Bulk seeds all active products into Google Sheets.
 * Useful for initializing the Products sheet from current desktop goods.
 * @param {Array<object>} products
 * @returns {Promise<number>} count of successfully synced items
 */
export async function syncAllProductsToGoogleSheets(products) {
  if (!Array.isArray(products) || products.length === 0) return 0;
  let count = 0;
  for (const item of products) {
    const ok = await saveProductToGoogleSheets(item);
    if (ok) count++;
  }
  return count;
}

/**
 * Fetches the master list of registered trade specialists / services from Google Sheets.
 * PUBLIC: Any visitor/device can query this.
 * @returns {Promise<Array<object>|null>}
 */
export async function fetchTradesmenFromGoogleSheets() {
  try {
    const res = await fetch(`${GOOGLE_SHEET_WEBHOOK_URL}?action=gettradesmen`);
    const data = await res.json();
    if (data && data.success && Array.isArray(data.tradesmen)) {
      return data.tradesmen;
    }
  } catch (err) {
    try {
      const postRes = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'gettradesmen' })
      });
      const postData = await postRes.json();
      if (postData && postData.success && Array.isArray(postData.tradesmen)) {
        return postData.tradesmen;
      }
    } catch (_) {}
  }
  return null;
}

/**
 * Saves a single trade specialist / craftsman profile to Google Sheets.
 * @param {object} trade
 * @returns {Promise<boolean>}
 */
export async function saveTradesmanToGoogleSheets(trade) {
  if (!trade || !trade.name) return false;
  try {
    const response = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'savetradesman',
        trade: trade
      })
    });
    const result = await response.json();
    return result?.success ?? true;
  } catch (err) {
    console.warn('[Google Sheet Sync] Failed to save tradesman to Google Sheet:', err);
    return false;
  }
}

/**
 * Bulk seeds all active tradesmen into Google Sheets.
 * @param {Array<object>} tradesmenList
 * @returns {Promise<number>} count of successfully synced items
 */
export async function syncAllTradesmenToGoogleSheets(tradesmenList) {
  if (!Array.isArray(tradesmenList) || tradesmenList.length === 0) return 0;
  let count = 0;
  for (const item of tradesmenList) {
    const ok = await saveTradesmanToGoogleSheets(item);
    if (ok) count++;
  }
  return count;
}

/**
 * Deletes a trade specialist profile from Google Sheets by ID.
 * @param {string} tradesmanId
 * @returns {Promise<boolean>}
 */
export async function deleteTradesmanFromGoogleSheets(tradesmanId) {
  if (!tradesmanId) return false;
  try {
    const response = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'deletetradesman',
        id: tradesmanId
      })
    });
    const result = await response.json();
    return result?.success ?? true;
  } catch (err) {
    console.warn('[Google Sheet Sync] Failed to delete tradesman from Google Sheet:', err);
    return false;
  }
}
