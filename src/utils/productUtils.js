/**
 * Product Expiration & Management Utilities for Vekyd Marketplace
 * Enforces the strict 30-day listing rule across all stores and storage mediums.
 */

export const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Checks if a product listing is more than 30 days old.
 * @param {object} item - product listing object
 * @param {number} [now=Date.now()]
 * @returns {boolean} true if expired, false otherwise
 */
export function isProductExpired(item, now = Date.now()) {
  if (!item) return false;

  // 1. Explicit expiresAt timestamp
  if (typeof item.expiresAt === 'number') {
    return item.expiresAt <= now;
  }

  // 2. Explicit createdAt timestamp
  if (typeof item.createdAt === 'number') {
    return (now - item.createdAt) >= THIRTY_DAYS_MS;
  }

  // 3. Fallback: Parse 13-digit Unix timestamp from ID (e.g. g-custom-1790861375614 or g-1786885630190)
  const idMatch = String(item.id || '').match(/(\d{13})/);
  if (idMatch) {
    const idTime = parseInt(idMatch[1], 10);
    if (!isNaN(idTime) && idTime > 1500000000000) {
      return (now - idTime) >= THIRTY_DAYS_MS;
    }
  }

  return false;
}

/**
 * Calculates remaining active days for a 30-day listing.
 * @param {object} item
 * @param {number} [now=Date.now()]
 * @returns {number} positive days remaining, or 0 / negative if expired
 */
export function getProductDaysLeft(item, now = Date.now()) {
  if (!item) return 0;

  if (typeof item.expiresAt === 'number') {
    return Math.ceil((item.expiresAt - now) / (1000 * 60 * 60 * 24));
  }

  if (typeof item.createdAt === 'number') {
    const expiresAt = item.createdAt + THIRTY_DAYS_MS;
    return Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24));
  }

  const idMatch = String(item.id || '').match(/(\d{13})/);
  if (idMatch) {
    const idTime = parseInt(idMatch[1], 10);
    if (!isNaN(idTime) && idTime > 1500000000000) {
      const expiresAt = idTime + THIRTY_DAYS_MS;
      return Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24));
    }
  }

  return 30;
}

/**
 * Filters a goods list returning only active, unexpired products.
 * @param {Array<object>} goods
 * @returns {Array<object>}
 */
export function filterActiveGoods(goods = []) {
  if (!Array.isArray(goods)) return [];
  const now = Date.now();
  return goods.filter(item => !isProductExpired(item, now));
}
