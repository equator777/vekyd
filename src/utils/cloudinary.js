/**
 * Cloudinary Media Upload Utility for Vekyd
 * Direct browser-to-cloud uploads using unsigned upload preset.
 * Supports image and video uploads with real-time progress tracking.
 */

import { compressImageToBlob } from './imageUtils';

export const CLOUDINARY_CLOUD_NAME = 'kq0bjcc0';
export const CLOUDINARY_UPLOAD_PRESET = 'vekyd_uploads';

/**
 * Uploads a file (image or video) directly to Cloudinary
 * Automatically pre-compresses photos in the browser (down to ~150-250 KB) before upload.
 * Videos are uploaded directly with streaming integrity.
 * @param {File} file - File object from input[type="file"] or drag-and-drop
 * @param {Function} [onProgress] - Optional callback (percent: number) => void
 * @param {string} [resourceType='auto'] - 'image', 'video', or 'auto'
 * @returns {Promise<{ url: string, publicId: string, format: string, resourceType: string, bytes: number }>}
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
          resolve({
            url: response.secure_url || response.url,
            publicId: response.public_id,
            format: response.format,
            resourceType: response.resource_type,
            bytes: response.bytes
          });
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
