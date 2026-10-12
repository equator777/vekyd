/**
 * Cloudinary Media Upload & Purge Utility for Vekyd
 * Direct browser-to-cloud uploads using unsigned upload preset,
 * and automated asset purging when 30-day product listings expire or are removed.
 */

import { compressImageToBlob } from './imageUtils';

export const CLOUDINARY_CLOUD_NAME = 'kq0bjcc0';
export const CLOUDINARY_UPLOAD_PRESET = 'vekyd_uploads';

/**
 * Uploads a file (image or video) directly to Cloudinary
 * Automatically pre-compresses photos in the browser (down to ~150-250 KB) before upload.
 * Requests delete_token for client-side deletion when products are removed or expire.
 * @param {File} file - File object from input[type="file"] or drag-and-drop
 * @param {Function} [onProgress] - Optional callback (percent: number) => void
 * @param {string} [resourceType='auto'] - 'image', 'video', or 'auto'
 * @returns {Promise<{ url: string, publicId: string, format: string, resourceType: string, bytes: number, deleteToken?: string }>}
 */
export async function uploadToCloudinary(file, onProgress = null, resourceType = 'auto') {
  if (!file) {
    throw new Error('No file provided for upload.');
  }

  // Auto-detect resourceType
  let type = resourceType;
  if (type === 'auto') {
    if (file.type && file.type.startsWith('video/')) {
      type = 'video';
    } else {
      type = 'image';
    }
  }

  // Client-Side Pre-Compression for images (reduces 5-10MB phone camera files to ~150-250 KB)
  let fileToUpload = file;
  if (type === 'image') {
    try {
      fileToUpload = await compressImageToBlob(file, 1200, 1200, 0.82);
    } catch (err) {
      console.warn('Pre-compression skipped, using original file:', err);
      fileToUpload = file;
    }
  }

  // Safety validations
  const maxImageBytes = 10 * 1024 * 1024;
  const maxVideoBytes = 50 * 1024 * 1024;

  if (type === 'image' && fileToUpload.size > maxImageBytes) {
    throw new Error('Image file is too large. Maximum size is 10 MB.');
  }

  if (type === 'video' && fileToUpload.size > maxVideoBytes) {
    throw new Error('Video file is too large. Maximum size is 50 MB.');
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${type}/upload`;

  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('return_delete_token', 'true');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);

    if (onProgress && xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          const result = {
            url: response.secure_url || response.url,
            publicId: response.public_id,
            format: response.format,
            resourceType: response.resource_type,
            bytes: response.bytes,
            deleteToken: response.delete_token || null
          };

          // Cache delete token mapping in localStorage for subsequent automatic deletion
          try {
            const tokenMap = JSON.parse(localStorage.getItem('tc_cloudinary_tokens') || '{}');
            tokenMap[result.url] = {
              publicId: result.publicId,
              deleteToken: result.deleteToken,
              resourceType: result.resourceType,
              createdAt: Date.now()
            };
            localStorage.setItem('tc_cloudinary_tokens', JSON.stringify(tokenMap));
          } catch (_) {}

          resolve(result);
        } catch (err) {
          reject(new Error('Failed to parse Cloudinary response.'));
        }
      } else {
        try {
          const errData = JSON.parse(xhr.responseText);
          reject(new Error(errData?.error?.message || `Upload failed with HTTP ${xhr.status}`));
        } catch (_) {
          reject(new Error(`Upload failed with HTTP ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error occurred while uploading to Cloudinary.'));
    };

    xhr.send(formData);
  });
}

/**
 * Computes SHA-1 hash using Web Crypto API in the browser.
 */
async function generateSha1(message) {
  try {
    const msgUint8 = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-1', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    console.warn('Crypto SHA-1 error:', e);
    return null;
  }
}

/**
 * Extracts Cloudinary public_id from a Cloudinary image URL.
 * @param {string} url 
 * @returns {string|null}
 */
export function getCloudinaryPublicId(url) {
  if (!url || typeof url !== 'string') return null;
  if (!url.includes('cloudinary.com')) return null;
  try {
    const parts = url.split('/upload/');
    if (parts.length < 2) return null;
    let path = parts[1];
    // Remove version segment e.g. v1234567890/
    path = path.replace(/^v\d+\//, '');
    // Remove query params
    path = path.split('?')[0];
    // Remove file extension
    const dotIndex = path.lastIndexOf('.');
    if (dotIndex !== -1) {
      path = path.substring(0, dotIndex);
    }
    return decodeURIComponent(path);
  } catch (err) {
    return null;
  }
}

/**
 * Retrieves stored Cloudinary credentials (configured by Admin in AdminPanel).
 */
export function getStoredCloudinaryCredentials() {
  try {
    const creds = JSON.parse(localStorage.getItem('tc_cloudinary_creds') || '{}');
    return {
      apiKey: creds.apiKey || '',
      apiSecret: creds.apiSecret || ''
    };
  } catch (_) {
    return { apiKey: '', apiSecret: '' };
  }
}

/**
 * Persists Cloudinary API credentials for signed image purge.
 */
export function saveStoredCloudinaryCredentials(apiKey, apiSecret) {
  localStorage.setItem('tc_cloudinary_creds', JSON.stringify({
    apiKey: (apiKey || '').trim(),
    apiSecret: (apiSecret || '').trim()
  }));
}

/**
 * Removes an image from Cloudinary using delete_token or signed destroy API.
 * @param {string} urlOrPublicId
 * @param {string} [customDeleteToken]
 * @returns {Promise<{ success: boolean, method?: string, error?: string }>}
 */
export async function deleteFromCloudinary(urlOrPublicId, customDeleteToken = null) {
  if (!urlOrPublicId) return { success: false, error: 'No URL or publicId provided.' };

  let publicId = getCloudinaryPublicId(urlOrPublicId) || urlOrPublicId;
  let deleteToken = customDeleteToken;

  // Retrieve stored token mapping
  try {
    const tokenMap = JSON.parse(localStorage.getItem('tc_cloudinary_tokens') || '{}');
    if (tokenMap[urlOrPublicId]) {
      if (!deleteToken) deleteToken = tokenMap[urlOrPublicId].deleteToken;
      if (!publicId) publicId = tokenMap[urlOrPublicId].publicId;
    }
  } catch (_) {}

  // 1. Delete via delete_by_token (available if uploaded via current browser session)
  if (deleteToken) {
    try {
      const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/delete_by_token`;
      const formData = new FormData();
      formData.append('token', deleteToken);

      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data && data.result === 'ok') {
        console.log(`[Cloudinary] Successfully deleted image via delete_token: ${publicId}`);
        cleanStoredCloudinaryToken(urlOrPublicId);
        return { success: true, method: 'delete_by_token' };
      }
    } catch (err) {
      console.warn(`[Cloudinary] delete_by_token attempt failed:`, err);
    }
  }

  // 2. Signed destroy API if Admin API Key & Secret are saved
  const creds = getStoredCloudinaryCredentials();
  if (creds.apiKey && creds.apiSecret && publicId) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      // Parameters sorted alphabetically: public_id, timestamp
      const signaturePayload = `public_id=${publicId}&timestamp=${timestamp}${creds.apiSecret}`;
      const signature = await generateSha1(signaturePayload);

      if (signature) {
        const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/destroy`;
        const formData = new FormData();
        formData.append('public_id', publicId);
        formData.append('timestamp', timestamp);
        formData.append('api_key', creds.apiKey);
        formData.append('signature', signature);

        const res = await fetch(endpoint, {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data && (data.result === 'ok' || data.result === 'not found')) {
          console.log(`[Cloudinary] Successfully deleted image via signed destroy API: ${publicId}`);
          cleanStoredCloudinaryToken(urlOrPublicId);
          return { success: true, method: 'signed_destroy', result: data.result };
        }
      }
    } catch (err) {
      console.warn(`[Cloudinary] Signed destroy API error:`, err);
    }
  }

  // Clean local token reference
  cleanStoredCloudinaryToken(urlOrPublicId);
  return { success: false, publicId, note: 'Token expired or credentials not set' };
}

function cleanStoredCloudinaryToken(url) {
  try {
    const tokenMap = JSON.parse(localStorage.getItem('tc_cloudinary_tokens') || '{}');
    if (tokenMap[url]) {
      delete tokenMap[url];
      localStorage.setItem('tc_cloudinary_tokens', JSON.stringify(tokenMap));
    }
  } catch (_) {}
}

/**
 * Removes all Cloudinary media associated with a product item to free up cloud storage.
 * @param {object} item - product listing object
 * @returns {Promise<number>} - count of processed images
 */
export async function deleteProductCloudinaryImages(item) {
  if (!item) return 0;
  const urls = [];
  if (item.image) urls.push(item.image);
  if (Array.isArray(item.images)) {
    item.images.forEach(u => {
      if (u && !urls.includes(u)) urls.push(u);
    });
  }

  const cloudinaryUrls = urls.filter(u => typeof u === 'string' && u.includes('cloudinary.com'));
  let deletedCount = 0;
  for (const url of cloudinaryUrls) {
    try {
      await deleteFromCloudinary(url);
      deletedCount++;
    } catch (err) {
      console.warn('[Cloudinary] Failed to delete image:', url, err);
    }
  }
  return deletedCount;
}
