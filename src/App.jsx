import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import AdBanner from './components/AdBanner';
import TradeCategoryBar from './components/TradeCategoryBar';
import GoodsMarketplace from './components/GoodsMarketplace';
import TradeDirectory from './components/TradeDirectory';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import SponsorPage from './components/SponsorPage';
import CategoryProductsPage from './components/CategoryProductsPage';

// Modals & Control Consoles
import PostGoodsModal from './components/Modals/PostGoodsModal';
import RegisterTradeModal from './components/Modals/RegisterTradeModal';
import ItemDetailModal from './components/Modals/ItemDetailModal';
import TradeDetailModal from './components/Modals/TradeDetailModal';
import QuoteModal from './components/Modals/QuoteModal';
import AuthModal from './components/Modals/AuthModal';
import SearchResultsModal from './components/Modals/SearchResultsModal';
import ContactModal from './components/Modals/ContactModal';
import QuickUploadModal from './components/Modals/QuickUploadModal';
import SafetyWarningModal from './components/Modals/SafetyWarningModal';
import AdminPanel from './components/Admin/AdminPanel';
import AdminPasswordModal from './components/Modals/AdminPasswordModal';
import CartDrawer from './components/CartDrawer';
import { trackVisitor } from './utils/visitorTracker';

import { INITIAL_GOODS, INITIAL_TRADESMEN, INITIAL_USERS, INITIAL_ADS, TRADE_CATEGORIES } from './data/initialData';
import initialJsonData from './data/initialData.json';
import { triggerAutoGitHubSync } from './utils/githubSync';
import { 
  deleteUserFromGoogleSheets, 
  fetchUsersFromGoogleSheets,
  fetchProductsFromGoogleSheets,
  saveProductToGoogleSheets,
  deleteProductFromGoogleSheets,
  syncAllProductsToGoogleSheets,
  fetchTradesmenFromGoogleSheets,
  saveTradesmanToGoogleSheets,
  deleteTradesmanFromGoogleSheets,
  syncAllTradesmenToGoogleSheets
} from './utils/googleSheetSync';
import { isProductExpired, filterActiveGoods } from './utils/productUtils';
import { deleteProductCloudinaryImages } from './utils/cloudinary';
import { completeGoogleAdminRedirectFromHash } from './utils/googleAdminAuth';
import { Sparkles } from 'lucide-react';

const sanitizeCurrency = (data) => {
  if (!data) return data;
  const jsonStr = JSON.stringify(data).replace(/\$/g, '₹');
  return JSON.parse(jsonStr);
};

const BUNDLED_UPDATED_AT = initialJsonData.updatedAt || '';

function checkAndPurgeStaleCacheOnDeploy() {
  const lastSyncedAt = localStorage.getItem('vekyd_data_synced_at') || '';

  if (BUNDLED_UPDATED_AT && BUNDLED_UPDATED_AT !== lastSyncedAt) {
    // Only purge legacy v1/v2 deprecated cache keys. NEVER wipe v3 user data!
    const legacyKeysToRemove = [
      'tc_users', 'tc_goods', 'tc_tradesmen', 'tc_ads',
      'tc_users_v2', 'tc_goods_v2', 'tc_tradesmen_v2', 'tc_ads_v2'
    ];
    legacyKeysToRemove.forEach(key => localStorage.removeItem(key));

    localStorage.setItem('vekyd_data_synced_at', BUNDLED_UPDATED_AT);

    console.log(`[Vekyd] Cache updated — deployed data updated at ${BUNDLED_UPDATED_AT}`);
    return true;
  }

  return false;
}

const CACHES_WERE_PURGED = checkAndPurgeStaleCacheOnDeploy();

function getSeededAdminUsers() {
  const map = new Map();
  const addSafe = (u) => {
    if (!u) return;
    const { passwordHash: _ignored, ...safeUser } = u;
    const k = (safeUser.fullPhone || safeUser.phone || safeUser.email || safeUser.id || '').toString().toLowerCase();
    if (k) map.set(k, safeUser);
  };

  sanitizeCurrency(INITIAL_USERS).forEach(addSafe);
  try {
    const saved = localStorage.getItem('tc_users_v3');
    if (saved) {
      const parsed = sanitizeCurrency(JSON.parse(saved));
      if (Array.isArray(parsed)) parsed.forEach(addSafe);
    }
  } catch (_) {}
  try {
    const localAuth = localStorage.getItem('tc_local_auth_users_v1');
    if (localAuth) {
      const parsedLocal = sanitizeCurrency(JSON.parse(localAuth));
      if (Array.isArray(parsedLocal)) parsedLocal.forEach(addSafe);
    }
  } catch (_) {}

  return Array.from(map.values());
}

export default function App() {
  // Navigation & Search State
  const [activeTab, setActiveTab] = useState('goods'); // 'goods' | 'trades' | 'sponsor' | 'all-goods'
  const [selectedSponsor, setSelectedSponsor] = useState(null);
  const [selectedProductCategory, setSelectedProductCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrade, setSelectedTrade] = useState('all');

  // Theme state
  const [theme, setTheme] = useState(() => localStorage.getItem('tc_theme') || 'dark');

  // Real-Time Visitor IP & Geolocation Tracking state
  const [visitorLogs, setVisitorLogs] = useState(() => {
    return JSON.parse(localStorage.getItem('tc_visitor_logs_v2') || '[]');
  });

  useEffect(() => {
    trackVisitor().then(logs => {
      if (logs && logs.length > 0) setVisitorLogs(logs);
    });
  }, []);

  // Dynamic Trade Categories state
  const [tradeCategories, setTradeCategories] = useState(() => {
    if (CACHES_WERE_PURGED) return TRADE_CATEGORIES;
    const saved = localStorage.getItem('tc_trade_categories_v2');
    return saved ? JSON.parse(saved) : TRADE_CATEGORIES;
  });

  // Core Data Persistence with v3 keys (SECURE: User database only loaded when Admin is authenticated)
  const [users, setUsers] = useState(() => {
    const isAdmin = sessionStorage.getItem('vekyd_admin_key') || sessionStorage.getItem('vekyd_admin_google_token');
    if (!isAdmin) return [];
    return getSeededAdminUsers();
  });

  const [goods, setGoods] = useState(() => {
    let savedGoods = [];
    const saved = localStorage.getItem('tc_goods_v3');
    if (saved) {
      try {
        savedGoods = JSON.parse(saved);
      } catch (_) {}
    }
    const map = new Map();
    INITIAL_GOODS.forEach(item => { if (item && item.id) map.set(item.id, item); });
    if (Array.isArray(savedGoods)) {
      savedGoods.forEach(item => { if (item && item.id) map.set(item.id, item); });
    }
    return sanitizeCurrency(filterActiveGoods(Array.from(map.values())));
  });

  const [tradesmen, setTradesmen] = useState(() => {
    let savedTradesmen = [];
    const saved = localStorage.getItem('tc_tradesmen_v3');
    if (saved) {
      try {
        savedTradesmen = JSON.parse(saved);
      } catch (_) {}
    }
    const map = new Map();
    INITIAL_TRADESMEN.forEach(item => { if (item && item.id) map.set(item.id, item); });
    if (Array.isArray(savedTradesmen)) {
      savedTradesmen.forEach(item => { if (item && item.id) map.set(item.id, item); });
    }
    return sanitizeCurrency(Array.from(map.values()));
  });

  const [ads, setAds] = useState(() => {
    if (CACHES_WERE_PURGED) return sanitizeCurrency(INITIAL_ADS);
    const saved = localStorage.getItem('tc_ads_v3');
    return sanitizeCurrency(saved ? JSON.parse(saved) : INITIAL_ADS);
  });

  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('tc_favorites_v3');
    return saved ? JSON.parse(saved) : ['g-1786885630190'];
  });

  const [cartItems, setCartItems] = useState(() => {
    const saved = localStorage.getItem('tc_cart_v3');
    return sanitizeCurrency(saved ? JSON.parse(saved) : []);
  });

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('tc_user_v3');
    return sanitizeCurrency(saved ? JSON.parse(saved) : null);
  });

  // Modal Visibility States
  const [isPostGoodsOpen, setIsPostGoodsOpen] = useState(false);
  const [isRegisterTradeOpen, setIsRegisterTradeOpen] = useState(false);
  const [selectedItemForDetail, setSelectedItemForDetail] = useState(null);
  const [selectedTradesmanForDetail, setSelectedTradesmanForDetail] = useState(null);
  const [tradesmanForQuote, setTradesmanForQuote] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAdminPasswordOpen, setIsAdminPasswordOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isQuickUploadOpen, setIsQuickUploadOpen] = useState(false);
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState(true);
  const [adminAuthError, setAdminAuthError] = useState('');
  const [sheetAuthRequired, setSheetAuthRequired] = useState(false);

  // Complete Google Sign-In OAuth redirect callback if returning from accounts.google.com
  useEffect(() => {
    let active = true;
    completeGoogleAdminRedirectFromHash()
      .then((authResult) => {
        if (!active || !authResult) return;
        sessionStorage.setItem('vekyd_admin_google_token', authResult.accessToken);
        if (authResult.adminKey) {
          sessionStorage.setItem('vekyd_admin_key', authResult.adminKey);
        }
        const baseProfile = INITIAL_USERS[0] || {};
        const adminProfile = {
          ...baseProfile,
          id: 'admin-master',
          name: authResult.googleUser?.name || baseProfile.name || 'Site Administrator',
          email: authResult.googleUser?.email || 'relentless.edge777@gmail.com',
          avatar: authResult.googleUser?.picture || baseProfile.avatar,
          role: 'Administrator (Owner)',
          userType: 'admin',
          authProvider: 'google'
        };
        setUsers(getSeededAdminUsers());
        setUser(adminProfile);
        setIsAdminPasswordOpen(false);
        setIsAdminModalOpen(true);
        setAdminAuthError('');
        showToast(`✓ Admin signed in with Google (${adminProfile.email})`);
        handleSyncUsersFromGoogleSheets(true, authResult.adminKey || '', authResult.accessToken);
      })
      .catch((err) => {
        if (!active) return;
        setAdminAuthError(err?.message || 'Google Sign-In authentication failed.');
        setIsAdminPasswordOpen(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Global window handler for Admin Prompt
  useEffect(() => {
    window.openAdminPrompt = () => {
      if (user && user.userType === 'admin') {
        setIsAdminModalOpen(true);
      } else {
        setIsAdminPasswordOpen(true);
      }
    };
  }, [user]);

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tc_theme', theme);
  }, [theme]);

  // Sync LocalStorage with v3 keys
  useEffect(() => { localStorage.setItem('tc_trade_categories_v2', JSON.stringify(tradeCategories)); }, [tradeCategories]);
  // SECURE: Only keep user database in localStorage for authenticated Admin session; remove for visitors
  useEffect(() => {
    if (sessionStorage.getItem('vekyd_admin_key') || sessionStorage.getItem('vekyd_admin_google_token')) {
      localStorage.setItem('tc_users_v3', JSON.stringify(users));
    } else {
      localStorage.removeItem('tc_users_v3');
    }
  }, [users]);
  useEffect(() => { localStorage.setItem('tc_goods_v3', JSON.stringify(goods)); }, [goods]);
  
  // Real-Time Universal Sync with Google Sheets Products (Runs automatically on Mobile & Desktop)
  useEffect(() => {
    let isMounted = true;
    const syncLiveGoodsFromSheets = async () => {
      try {
        const liveProducts = await fetchProductsFromGoogleSheets();
        if (isMounted && Array.isArray(liveProducts)) {
          console.log(`[Google Sheet Sync] Successfully received ${liveProducts.length} live products from Google Sheets.`);
          const activeLive = liveProducts.filter(i => !isProductExpired(i));
          if (activeLive.length > 0) {
            setGoods(prev => {
              const map = new Map();
              sanitizeCurrency(filterActiveGoods(INITIAL_GOODS)).forEach(item => { if (item && item.id) map.set(item.id, item); });
              prev.forEach(item => { if (item && item.id) map.set(item.id, item); });
              activeLive.forEach(item => { if (item && item.id) map.set(item.id, item); });
              const merged = sanitizeCurrency(filterActiveGoods(Array.from(map.values())));
              localStorage.setItem('tc_goods_v3', JSON.stringify(merged));
              return merged;
            });
          }
        }
      } catch (err) {
        console.warn('[Google Sheet Sync] Live products query notice:', err);
      }
    };

    syncLiveGoodsFromSheets();
    return () => { isMounted = false; };
  }, []);

  // Real-Time Universal Sync with Google Sheets Services/Tradesmen (Runs automatically on Mobile & Desktop)
  useEffect(() => {
    let isMounted = true;
    const syncLiveTradesmenFromSheets = async () => {
      try {
        const liveTradesmen = await fetchTradesmenFromGoogleSheets();
        if (isMounted && Array.isArray(liveTradesmen)) {
          console.log(`[Google Sheet Sync] Successfully received ${liveTradesmen.length} live trade specialists from Google Sheets.`);
          setTradesmen(() => {
            const sheetIds = new Set(liveTradesmen.map(t => t.id));
            const merged = [
              ...liveTradesmen,
              ...INITIAL_TRADESMEN.filter(t => !sheetIds.has(t.id) && !t.id.startsWith('t-custom'))
            ];
            const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());
            localStorage.setItem('tc_tradesmen_v3', JSON.stringify(unique));
            return sanitizeCurrency(unique);
          });
        }
      } catch (err) {
        console.warn('[Google Sheet Sync] Live tradesmen query notice:', err);
      }
    };

    syncLiveTradesmenFromSheets();
    return () => { isMounted = false; };
  }, []);
  useEffect(() => { localStorage.setItem('tc_tradesmen_v3', JSON.stringify(tradesmen)); }, [tradesmen]);
  useEffect(() => { localStorage.setItem('tc_ads_v3', JSON.stringify(ads)); }, [ads]);
  useEffect(() => { localStorage.setItem('tc_favorites_v3', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem('tc_cart_v3', JSON.stringify(cartItems)); }, [cartItems]);
  useEffect(() => {
    if (user) localStorage.setItem('tc_user_v3', JSON.stringify(user));
    else localStorage.removeItem('tc_user_v3');
  }, [user]);

  // Count active goods posted by current user for 1-item limit check
  const currentUserActiveGoodsCount = user ? goods.filter(g => g.sellerId === user.id).length : 0;

  // -------------------------------------------------------------
  // SECURE AUTH GUARDS FOR POSTING & OFFERING SERVICES
  // -------------------------------------------------------------
  const handleOpenSellModal = () => {
    if (!user) {
      showToast('🔒 Please sign in or register to sell products on Vekyd.');
      setIsAuthModalOpen(true);
      return;
    }
    if (user.userType === 'general' && currentUserActiveGoodsCount >= 1) {
      showToast('⚠️ General Tier Limit Reached (1 Item Max). Upgrade to Business!');
      setIsAuthModalOpen(true);
      return;
    }
    setIsPostGoodsOpen(true);
  };

  const handleOpenOfferModal = () => {
    if (!user) {
      showToast('🔒 Please sign in or register to offer services on Vekyd.');
      setIsAuthModalOpen(true);
      return;
    }
    setIsRegisterTradeOpen(true);
  };

  // Deep-link & browser navigation sync for Sponsor Page
  useEffect(() => {
    const handleUrlRouting = () => {
      try {
        const qs = new URLSearchParams(window.location.search);
        const tabParam = qs.get('tab');
        const sponsorParam = qs.get('sponsor');
        if (tabParam === 'sponsor' || sponsorParam) {
          setActiveTab('sponsor');
          if (sponsorParam && ads && ads.length > 0) {
            const matched = ads.find(a =>
              a.sponsorName?.toLowerCase() === sponsorParam.toLowerCase() ||
              a.title?.toLowerCase().includes(sponsorParam.toLowerCase())
            );
            if (matched) setSelectedSponsor(matched);
          }
        } else if (tabParam === 'all-goods') {
          setActiveTab('all-goods');
          const catParam = qs.get('cat');
          if (catParam) setSelectedProductCategory(catParam);
        } else if (!tabParam) {
          setActiveTab(prev => (prev === 'sponsor' || prev === 'all-goods') ? 'goods' : prev);
        }
      } catch (err) {
        console.warn('URL routing parse error:', err);
      }
    };

    handleUrlRouting();
    window.addEventListener('popstate', handleUrlRouting);
    return () => window.removeEventListener('popstate', handleUrlRouting);
  }, [ads]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Helper for Instant Live GitHub Sync & Netlify Deployment (Used only for content)
  const syncLiveToGitHub = (updatedUsers = users, updatedGoods = goods, updatedTradesmen = tradesmen, updatedAds = ads, updatedCategories = tradeCategories, msg) => {
    triggerAutoGitHubSync({
      users: updatedUsers,
      goods: updatedGoods,
      tradesmen: updatedTradesmen,
      ads: updatedAds,
      tradeCategories: updatedCategories,
      commitMessage: msg,
      onSyncStart: () => {
        showToast('⚡ Live Auto-Push: Committing updates to GitHub...');
      },
      onSyncSuccess: () => {
        showToast('✓ Live Site Updated on GitHub! Netlify is auto-deploying (~30s)');
      },
      onSyncError: (err) => {
        console.error('GitHub auto-sync error:', err);
      }
    });
  };

  // Live synchronization with Google Sheets User Database (SECURE: Admin Only)
  const handleSyncUsersFromGoogleSheets = async (silent = false, adminKey = '', googleToken = '') => {
    const key = adminKey || sessionStorage.getItem('vekyd_admin_key') || '';
    const gToken = googleToken || sessionStorage.getItem('vekyd_admin_google_token') || '';
    if (!key && !gToken) {
      if (!silent) showToast('Admin authentication required.');
      return false;
    }

    try {
      const liveUsers = await fetchUsersFromGoogleSheets(key, gToken);
      setSheetAuthRequired(false);
      if (key) {
        sessionStorage.setItem('vekyd_admin_key', key);
      }
      if (liveUsers && liveUsers.length > 0) {
        setUsers(prev => {
          const map = new Map();
          // Seed with current users + initial/local users
          [...getSeededAdminUsers(), ...prev].forEach(u => {
            const k = (u.fullPhone || u.phone || u.email || u.id || '').toString().toLowerCase();
            if (k) map.set(k, u);
          });
          // Merge live users from Google Sheets
          liveUsers.forEach(u => {
            const k = (u.fullPhone || u.phone || u.email || u.id || '').toString().toLowerCase();
            if (k) {
              map.set(k, { ...map.get(k), ...u });
            }
          });
          const merged = Array.from(map.values());
          localStorage.setItem('tc_users_v3', JSON.stringify(merged));
          return merged;
        });
        if (!silent) {
          showToast(`✓ Synced ${liveUsers.length} accounts from Google Sheet!`);
        }
        return true;
      } else {
        setUsers(prev => (prev.length > 0 ? prev : getSeededAdminUsers()));
        if (!silent) {
          showToast('Google Sheet sync complete (Up to date)');
        }
        return true;
      }
    } catch (err) {
      console.warn('Google Sheet sync error:', err);
      if (err?.code === 'UNAUTHORIZED') {
        setSheetAuthRequired(true);
        setUsers(prev => (prev.length > 0 ? prev : getSeededAdminUsers()));
        if (!silent) showToast('Enter your Google Sheet Admin Key to sync sheet users (or redeploy Code_gs.txt).');
      } else if (!silent) {
        showToast('Sync check finished');
      }
      return false;
    }
  };

  // SECURE: Auto-sync users ONLY when Admin Panel is authenticated and open
  useEffect(() => {
    if (isAdminModalOpen && (sessionStorage.getItem('vekyd_admin_key') || sessionStorage.getItem('vekyd_admin_google_token'))) {
      handleSyncUsersFromGoogleSheets(true);
    }
  }, [isAdminModalOpen]);

  // User & Admin Handlers
  const handleAddUser = (newUser) => {
    const updatedUsers = [newUser, ...users];
    setUsers(updatedUsers);
    showToast(`✓ User "${newUser.name}" added to system!`);
    syncLiveToGitHub(updatedUsers, goods, tradesmen, ads, tradeCategories, `admin: add user ${newUser.name}`);
  };

  const handleDeleteUser = (userId) => {
    const userToDelete = users.find(u => u.id === userId);
    const updatedUsers = users.filter(u => u.id !== userId);
    setUsers(updatedUsers);
    showToast(`✓ Removed ${userToDelete?.name || 'User'} from site & syncing Google Sheet...`);
    syncLiveToGitHub(updatedUsers, goods, tradesmen, ads, tradeCategories, `admin: delete user ${userId}`);

    if (userToDelete) {
      deleteUserFromGoogleSheets(userToDelete);
    }
  };

  const handleToggleBusinessTier = (userId) => {
    let targetUserName = '';
    let updatedActiveUser = null;
    const updatedUsers = users.map(u => {
      if (u.id === userId) {
        targetUserName = u.name;
        const isNowBusiness = u.userType !== 'business';
        const modified = {
          ...u,
          userType: isNowBusiness ? 'business' : 'general',
          role: isNowBusiness ? 'Verified Business Member (₹500/mo)' : 'General Seller (1 Item Max)',
          subscriptionExpiresAt: isNowBusiness ? Date.now() + 30 * 24 * 60 * 60 * 1000 : null
        };
        if (user && user.id === userId) {
          updatedActiveUser = modified;
        }
        return modified;
      }
      return u;
    });
    setUsers(updatedUsers);
    if (updatedActiveUser) {
      setUser(updatedActiveUser);
    }
    showToast('✓ Updated user membership tier!');
    syncLiveToGitHub(updatedUsers, goods, tradesmen, ads, tradeCategories, `membership: toggle business tier for ${targetUserName}`);
  };

  // Automatically purge any product listing older than 30 days on load across all storage & Cloudinary
  useEffect(() => {
    const checkAndPurgeExpired = async () => {
      let rawGoods = [];
      const saved = localStorage.getItem('tc_goods_v3');
      if (saved) {
        try { rawGoods = JSON.parse(saved); } catch (_) {}
      }
      if (!rawGoods.length) rawGoods = goods;

      const expired = rawGoods.filter(isProductExpired);
      if (expired.length > 0) {
        const activeOnly = rawGoods.filter(g => !isProductExpired(g));
        const expiredIds = new Set(expired.map(i => i.id));

        console.log(`[Vekyd] Automatically purging ${expired.length} expired product(s) (>30 days old).`);
        setGoods(activeOnly);
        setFavorites(prev => prev.filter(id => !expiredIds.has(id)));
        setCartItems(prev => prev.filter(item => !expiredIds.has(item.id)));
        localStorage.setItem('tc_goods_v3', JSON.stringify(activeOnly));

        // Purge Cloudinary images for expired products to free up storage
        for (const item of expired) {
          await deleteProductCloudinaryImages(item);
        }

        syncLiveToGitHub(users, activeOnly, tradesmen, ads, tradeCategories, `marketplace: auto-purged ${expired.length} expired listing(s) (>30 days) and freed Cloudinary space`);
      }
    };

    checkAndPurgeExpired();
  }, []);

  // Goods Handlers
  const handleAddGoods = (newItem) => {
    const updatedGoods = [newItem, ...goods];
    setGoods(updatedGoods);
    showToast(`✓ Published listing "${newItem.title}" (Valid for 30 Days)!`);
    saveProductToGoogleSheets(newItem);
    syncLiveToGitHub(users, updatedGoods, tradesmen, ads, tradeCategories, `marketplace: new product listing "${newItem.title}"`);
  };

  const handleDeleteGoods = async (goodsId) => {
    const targetItem = goods.find(g => g.id === goodsId);
    const updatedGoods = goods.filter(g => g.id !== goodsId);
    setGoods(updatedGoods);
    setFavorites(prev => prev.filter(id => !goodsId || id !== goodsId));
    setCartItems(prev => prev.filter(item => !goodsId || item.id !== goodsId));
    showToast('Product listing removed and cloud storage freed');

    deleteProductFromGoogleSheets(goodsId);

    if (targetItem) {
      await deleteProductCloudinaryImages(targetItem);
    }

    syncLiveToGitHub(users, updatedGoods, tradesmen, ads, tradeCategories, `marketplace: delete item ${goodsId}`);
  };

  const handlePurgeExpiredGoods = async () => {
    const expired = goods.filter(isProductExpired);
    if (expired.length === 0) {
      showToast('✓ All current listings are active and within their 30-day window!');
      return 0;
    }

    const activeOnly = goods.filter(g => !isProductExpired(g));
    const expiredIds = new Set(expired.map(i => i.id));

    setGoods(activeOnly);
    setFavorites(prev => prev.filter(id => !expiredIds.has(id)));
    setCartItems(prev => prev.filter(item => !expiredIds.has(item.id)));
    localStorage.setItem('tc_goods_v3', JSON.stringify(activeOnly));

    for (const exp of expired) {
      deleteProductFromGoogleSheets(exp.id);
    }

    let imagesPurged = 0;
    for (const item of expired) {
      const count = await deleteProductCloudinaryImages(item);
      imagesPurged += count;
    }

    showToast(`✓ Removed ${expired.length} expired product(s) and purged Cloudinary assets!`);
    syncLiveToGitHub(users, activeOnly, tradesmen, ads, tradeCategories, `marketplace: purged ${expired.length} expired product(s) (>30 days) and freed Cloudinary space`);
    return expired.length;
  };

  const handleUpdateGoods = (updatedItem) => {
    const updatedGoods = goods.map(g => g.id === updatedItem.id ? updatedItem : g);
    setGoods(updatedGoods);
    showToast(`✓ Updated listing "${updatedItem.title}"!`);
    saveProductToGoogleSheets(updatedItem);
    syncLiveToGitHub(users, updatedGoods, tradesmen, ads, tradeCategories, `marketplace: update item "${updatedItem.title}"`);
  };

  const handleRenewGoodsExpiry = (goodsId) => {
    let target = null;
    const updatedGoods = goods.map(g => {
      if (g.id === goodsId) {
        target = {
          ...g,
          expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000
        };
        return target;
      }
      return g;
    });
    setGoods(updatedGoods);
    if (target) saveProductToGoogleSheets(target);
    showToast('✓ Renewed 30-day listing validity!');
    syncLiveToGitHub(users, updatedGoods, tradesmen, ads, tradeCategories, `marketplace: renew 30-day expiry for ${goodsId}`);
  };

  const handleToggleFavorite = (itemId) => {
    setFavorites(prev => {
      const exists = prev.includes(itemId);
      if (exists) {
        showToast('Removed from favorites');
        return prev.filter(id => id !== itemId);
      } else {
        showToast('Added to your favorites!');
        return [...prev, itemId];
      }
    });
  };

  // Ad Banner Handlers
  const handleAdClick = (ad) => {
    if (!ad) return;
    setAds(prev => prev.map(a => a.id === ad.id ? { ...a, clicks: (a.clicks || 0) + 1 } : a));

    if (ad.url || ad.website || ad.externalLink) {
      window.open(ad.url || ad.website || ad.externalLink, '_blank');
      return;
    }

    setSelectedSponsor(ad);
    setActiveTab('sponsor');

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'sponsor');
      if (ad.sponsorName) url.searchParams.set('sponsor', ad.sponsorName);
      if (ad.discountCode) url.searchParams.set('offer', ad.discountCode);
      window.history.pushState({}, '', url.toString());
    } catch (e) {
      console.warn('URL update failed:', e);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromSponsor = () => {
    setActiveTab('goods');
    setSelectedSponsor(null);

    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      url.searchParams.delete('sponsor');
      url.searchParams.delete('offer');
      window.history.pushState({}, '', url.toString());
    } catch (e) {
      console.warn('URL cleanup failed:', e);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Category-wise All Products Handlers
  const handleOpenAllProducts = (category = 'all') => {
    setSelectedProductCategory(category || 'all');
    setActiveTab('all-goods');

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'all-goods');
      if (category && category !== 'all') {
        url.searchParams.set('cat', category);
      } else {
        url.searchParams.delete('cat');
      }
      window.history.pushState({}, '', url.toString());
    } catch (e) {
      console.warn('URL update failed:', e);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromAllProducts = () => {
    setActiveTab('goods');
    setSelectedProductCategory('all');

    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('tab');
      url.searchParams.delete('cat');
      window.history.pushState({}, '', url.toString());
    } catch (e) {
      console.warn('URL cleanup failed:', e);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cart Handlers
  const handleAddToCart = (item) => {
    setCartItems(prev => {
      const existingIndex = prev.findIndex(i => i.id === item.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity = (updated[existingIndex].quantity || 1) + 1;
        return updated;
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    showToast(`✓ Added "${item.title}" to cart!`);
  };

  const handleUpdateCartQuantity = (itemId, newQty) => {
    if (newQty <= 0) {
      handleRemoveCartItem(itemId);
      return;
    }
    setCartItems(prev => prev.map(i => i.id === itemId ? { ...i, quantity: newQty } : i));
  };

  const handleRemoveCartItem = (itemId) => {
    setCartItems(prev => prev.filter(i => i.id !== itemId));
    showToast('Item removed from cart');
  };

  // Tradesmen Handlers
  const handleRegisterTrade = (newPro) => {
    const updatedTradesmen = [newPro, ...tradesmen];
    setTradesmen(updatedTradesmen);

    const catName = newPro.tradeCategory;
    const catId = catName.toLowerCase().replace(/\s+/g, '-');

    const catExists = tradeCategories.some(c => c.id === catId || c.name.toLowerCase() === catName.toLowerCase());
    const updatedCategories = catExists
      ? tradeCategories
      : [
        ...tradeCategories,
        {
          id: catId,
          name: catName,
          icon: 'Sparkles',
          count: '1+',
          gradient: 'from-cyan-500 to-indigo-600',
          description: `Specialized ${catName} contracting services`
        }
      ];

    if (!catExists) {
      setTradeCategories(updatedCategories);
    }

    setActiveTab('trades');
    setSelectedTrade(catId);
    showToast(`✓ Welcome ${newPro.name}! Profile registered under ${catName}.`);
    saveTradesmanToGoogleSheets(newPro);
    syncLiveToGitHub(users, goods, updatedTradesmen, ads, updatedCategories, `tradesmen: register craftsman profile "${newPro.name}" (${catName})`);
  };

  const handleDeleteTradesman = (tradesmanId) => {
    const target = tradesmen.find(t => t.id === tradesmanId);
    const updatedTradesmen = tradesmen.filter(t => t.id !== tradesmanId);
    setTradesmen(updatedTradesmen);
    localStorage.setItem('tc_tradesmen_v3', JSON.stringify(updatedTradesmen));
    showToast(`✓ Removed ${target?.name || 'Trade Specialist'} from site & Google Sheets`);

    deleteTradesmanFromGoogleSheets(tradesmanId);
    syncLiveToGitHub(users, goods, updatedTradesmen, ads, tradeCategories, `tradesmen: delete profile ${tradesmanId}`);
  };

  const handleAddAd = (newAd) => {
    const updatedAds = [newAd, ...ads];
    setAds(updatedAds);
    showToast('✓ Published new sponsored business banner!');
    syncLiveToGitHub(users, goods, tradesmen, updatedAds, tradeCategories, `ads: add sponsor banner "${newAd.sponsorName}"`);
  };

  const handleDeleteAd = (adId) => {
    const updatedAds = ads.filter(a => a.id !== adId);
    setAds(updatedAds);
    showToast('Ad banner removed');
    syncLiveToGitHub(users, goods, tradesmen, updatedAds, tradeCategories, `ads: delete banner ${adId}`);
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-slate-950 text-white selection:bg-indigo-500 selection:text-white pb-24 md:pb-0">

      {/* Toast Notification Floating */}
      {toastMessage && (
        <div className="fixed top-3 left-4 right-4 sm:top-20 sm:left-auto sm:right-6 sm:max-w-sm z-50 px-4 py-3 rounded-2xl bg-indigo-600 text-white font-bold text-xs shadow-2xl border border-indigo-400/40 flex items-center gap-2 animate-fade-in backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-cyan-300 animate-spin" style={{ animationDuration: '4s' }} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)}
        setIsCartOpen={setIsCartOpen}
        favoritesCount={favorites.length}
        openPostGoodsModal={handleOpenSellModal}
        openRegisterTradeModal={handleOpenOfferModal}
        openAuthModal={() => setIsAuthModalOpen(true)}
        openAdminModal={() => setIsAdminModalOpen(true)}
        openQuickUploadModal={() => setIsQuickUploadOpen(true)}
        user={user}
        theme={theme}
        toggleTheme={toggleTheme}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      {activeTab === 'sponsor' ? (
        <SponsorPage
          sponsor={selectedSponsor}
          onBack={handleBackFromSponsor}
        />
      ) : activeTab === 'all-goods' ? (
        <CategoryProductsPage
          goods={goods}
          onSelectItem={(item) => setSelectedItemForDetail(item)}
          onAddToCart={handleAddToCart}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          openPostGoodsModal={handleOpenSellModal}
          onBack={handleBackFromAllProducts}
          initialCategory={selectedProductCategory}
        />
      ) : (
        <>
          {/* Hero Showcase */}
          <Hero
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            openPostGoodsModal={handleOpenSellModal}
            openRegisterTradeModal={handleOpenOfferModal}
          />

          {/* Monetized Sponsored Business Ad Banner */}
          <AdBanner
            ads={ads}
            onAdClick={handleAdClick}
            openRegisterBusiness={() => setIsAuthModalOpen(true)}
          />

          {/* Trade Category Quick Bar */}
          <TradeCategoryBar
            selectedTrade={selectedTrade}
            setSelectedTrade={(tradeId) => {
              setSelectedTrade(tradeId);
              if (tradeId !== 'all') {
                setActiveTab('trades');
              }
            }}
            tradeCategories={tradeCategories}
          />

          {/* Main Dynamic Body Switcher */}
          <main className="flex-1">
            {activeTab === 'goods' ? (
              <GoodsMarketplace
                goods={goods}
                onSelectItem={(item) => setSelectedItemForDetail(item)}
                onAddToCart={handleAddToCart}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                searchQuery={searchQuery}
                openPostGoodsModal={handleOpenSellModal}
                openQuickUploadModal={() => setIsQuickUploadOpen(true)}
                onViewAll={handleOpenAllProducts}
              />
            ) : (
              <TradeDirectory
                tradesmen={tradesmen}
                selectedTrade={selectedTrade}
                setSelectedTrade={setSelectedTrade}
                onSelectTradesman={(pro) => setSelectedTradesmanForDetail(pro)}
                onRequestQuote={(pro) => setTradesmanForQuote(pro)}
                openRegisterTradeModal={handleOpenOfferModal}
                searchQuery={searchQuery}
              />
            )}
          </main>
        </>
      )}

      {/* Footer */}
      <Footer
        setSelectedTrade={setSelectedTrade}
        setActiveTab={setActiveTab}
        openContactModal={() => setIsContactModalOpen(true)}
      />

      {/* Modals & Drawers */}
      <PostGoodsModal
        isOpen={isPostGoodsOpen}
        onClose={() => setIsPostGoodsOpen(false)}
        onAddGoods={handleAddGoods}
        currentUser={user}
        userActiveGoodsCount={currentUserActiveGoodsCount}
        openAuthModal={() => setIsAuthModalOpen(true)}
      />

      <RegisterTradeModal
        isOpen={isRegisterTradeOpen}
        onClose={() => setIsRegisterTradeOpen(false)}
        onRegisterTrade={handleRegisterTrade}
        tradeCategories={tradeCategories}
        currentUser={user}
        openAuthModal={() => setIsAuthModalOpen(true)}
      />

      <ItemDetailModal
        item={selectedItemForDetail}
        onClose={() => setSelectedItemForDetail(null)}
        onAddToCart={handleAddToCart}
        isFavorite={selectedItemForDetail ? favorites.includes(selectedItemForDetail.id) : false}
        onToggleFavorite={handleToggleFavorite}
      />

      <TradeDetailModal
        tradesman={selectedTradesmanForDetail}
        currentUser={user}
        onClose={() => setSelectedTradesmanForDetail(null)}
        onRequestQuote={(pro) => setTradesmanForQuote(pro)}
        onDeleteTradesman={handleDeleteTradesman}
      />

      <QuoteModal
        isOpen={!!tradesmanForQuote}
        onClose={() => setTradesmanForQuote(null)}
        tradesman={tradesmanForQuote}
      />

      {/* Auth Modal with Isolated Session State */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={user}
        tradeCategories={tradeCategories}
        onLogin={(u) => {
          setUser(u);
          setUsers(prev => {
            const exists = prev.some(existing => existing.id === u.id);
            return exists ? prev : [u, ...prev];
          });
          showToast(`Logged in as ${u.name}`);
        }}
        onLogout={() => {
          sessionStorage.removeItem('vekyd_admin_key');
          sessionStorage.removeItem('vekyd_admin_google_token');
          setUser(null);
          showToast('Signed out');
        }}
      />

      <AdminPasswordModal
        isOpen={isAdminPasswordOpen}
        initialError={adminAuthError}
        onClose={() => {
          setIsAdminPasswordOpen(false);
          setAdminAuthError('');
        }}
        onAdminSuccess={(authResult) => {
          setIsAdminPasswordOpen(false);
          const verifiedKey = typeof authResult === 'string' ? authResult : (authResult?.verifiedKey || '');
          const googleToken = typeof authResult === 'object' ? (authResult?.googleToken || '') : '';
          const googleUser = typeof authResult === 'object' ? (authResult?.googleUser || null) : null;

          const baseProfile = INITIAL_USERS[0] || {};
          const adminProfile = {
            ...baseProfile,
            id: 'admin-master',
            name: googleUser?.name || baseProfile.name || 'Site Administrator',
            email: googleUser?.email || 'relentless.edge777@gmail.com',
            avatar: googleUser?.picture || baseProfile.avatar,
            role: 'Administrator (Owner)',
            userType: 'admin',
            authProvider: googleUser ? 'google' : 'password'
          };
          setUsers(getSeededAdminUsers());
          setUser(adminProfile);
          setIsAdminModalOpen(true);
          showToast(
            googleUser
              ? `✓ Admin signed in with Google (${googleUser.email})`
              : '✓ Site Owner Admin Authenticated Successfully!'
          );
          handleSyncUsersFromGoogleSheets(true, verifiedKey, googleToken);
        }}
      />

      <AdminPanel
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        users={users}
        onAddUser={handleAddUser}
        onDeleteUser={handleDeleteUser}
        onToggleBusinessTier={handleToggleBusinessTier}
        onSyncGoogleSheets={handleSyncUsersFromGoogleSheets}
        sheetAuthRequired={sheetAuthRequired}
        goods={goods}
        onAddGoods={handleAddGoods}
        onUpdateGoods={handleUpdateGoods}
        onDeleteGoods={handleDeleteGoods}
        onRenewGoodsExpiry={handleRenewGoodsExpiry}
        onPurgeExpiredGoods={handlePurgeExpiredGoods}
        tradesmen={tradesmen}
        onDeleteTradesman={handleDeleteTradesman}
        ads={ads}
        onAddAd={handleAddAd}
        onDeleteAd={handleDeleteAd}
        visitorLogs={visitorLogs}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
      />

      <SearchResultsModal
        isOpen={Boolean(searchQuery && searchQuery.trim() !== '')}
        onClose={() => setSearchQuery('')}
        searchQuery={searchQuery}
        goods={goods}
        tradesmen={tradesmen}
        onSelectItem={(item) => setSelectedItemForDetail(item)}
        onSelectTradesman={(pro) => setSelectedTradesmanForDetail(pro)}
      />

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        showToast={showToast}
      />

      <QuickUploadModal
        isOpen={isQuickUploadOpen}
        onClose={() => setIsQuickUploadOpen(false)}
        openPostGoodsModal={handleOpenSellModal}
        openRegisterTradeModal={handleOpenOfferModal}
      />

      <SafetyWarningModal
        isOpen={isSafetyModalOpen}
        onClose={() => setIsSafetyModalOpen(false)}
      />

      {/* Floating Mobile Bottom Dock */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)}
        setIsCartOpen={setIsCartOpen}
        openPostGoodsModal={handleOpenSellModal}
        openRegisterTradeModal={handleOpenOfferModal}
      />

    </div>
  );
}