import React, { useState, useEffect } from 'react';
import { 
  X, 
  ShieldCheck, 
  Users, 
  ShoppingBag, 
  IndianRupee, 
  UserPlus, 
  Trash2, 
  RotateCcw, 
  CheckCircle2, 
  PlusCircle, 
  Search, 
  Sparkles,
  BarChart3,
  Globe,
  Globe2,
  MapPin,
  Clock,
  Smartphone,
  Laptop,
  Activity,
  Upload,
  Download,
  Pencil,
  Save,
  AlertCircle,
  TrendingUp,
  Tag,
  Key,
  HardDrive,
  Wrench
} from 'lucide-react';
import { commitDataToGitHub } from '../../utils/githubSync';
import { syncAllProductsToGoogleSheets } from '../../utils/googleSheetSync';
import { GOODS_CATEGORIES } from '../../data/initialData';
import ImageUploader from '../Common/ImageUploader';
import { handleImageError, DEFAULT_AVATAR_FALLBACK, DEFAULT_PRODUCT_FALLBACK, DEFAULT_AD_FALLBACK } from '../../utils/imageUtils';
import { isProductExpired, getProductDaysLeft } from '../../utils/productUtils';
import { getStoredCloudinaryCredentials, saveStoredCloudinaryCredentials } from '../../utils/cloudinary';
import { getGoogleClientId, saveGoogleClientId, ADMIN_GOOGLE_EMAILS } from '../../utils/googleAdminAuth';

export default function AdminPanel({
  isOpen,
  onClose,
  users,
  onAddUser,
  onDeleteUser,
  onToggleBusinessTier,
  onSyncGoogleSheets,
  sheetAuthRequired = false,
  goods,
  onAddGoods,
  onUpdateGoods,
  onDeleteGoods,
  onRenewGoodsExpiry,
  onPurgeExpiredGoods,
  tradesmen = [],
  onDeleteTradesman,
  ads,
  onAddAd,
  onDeleteAd,
  visitorLogs = []
}) {
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'listings' | 'trades' | 'ads' | 'analytics' | 'github'
  const [userSearch, setUserSearch] = useState('');
  const [tradeSearch, setTradeSearch] = useState('');
  
  const [ghOwner, setGhOwner] = useState(() => {
    const savedOwner = localStorage.getItem('vekyd_gh_owner');
    return !savedOwner || savedOwner === 'vekyd-org' ? 'equator777' : savedOwner;
  });
  const [ghRepo, setGhRepo] = useState(() => localStorage.getItem('vekyd_gh_repo') || 'vekyd');
  const [ghToken, setGhToken] = useState(() => localStorage.getItem('vekyd_gh_token') || '');
  const [autoPush, setAutoPush] = useState(() => localStorage.getItem('vekyd_gh_auto_push') !== 'false');
  const [googleClientId, setGoogleClientId] = useState(() => getGoogleClientId());

  const [isDeploying, setIsDeploying] = useState(false);
  const [deployStatus, setDeployStatus] = useState(null);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [sheetsSyncMsg, setSheetsSyncMsg] = useState(null);

  const handleSyncGoodsToSheets = async () => {
    setIsSyncingSheets(true);
    setSheetsSyncMsg({ type: 'info', message: 'Connecting to Google Sheets and uploading all active product listings...' });
    try {
      const count = await syncAllProductsToGoogleSheets(goods);
      setSheetsSyncMsg({ type: 'success', message: `✓ Successfully synced ${count} products to Google Sheets! All mobile & desktop devices will load them immediately.` });
    } catch (err) {
      setSheetsSyncMsg({ type: 'error', message: `Google Sheets sync error: ${err.message}` });
    } finally {
      setIsSyncingSheets(false);
      setTimeout(() => setSheetsSyncMsg(null), 6000);
    }
  };

  // Sync repository configuration and auto push settings to localStorage
  useEffect(() => {
    localStorage.setItem('vekyd_gh_owner', ghOwner);
    localStorage.setItem('vekyd_gh_repo', ghRepo);
    localStorage.setItem('vekyd_gh_auto_push', autoPush ? 'true' : 'false');
    if (ghToken) {
      localStorage.setItem('vekyd_gh_token', ghToken);
    } else {
      localStorage.removeItem('vekyd_gh_token');
    }
  }, [ghOwner, ghRepo, ghToken, autoPush]);

  // New User Form State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserType, setNewUserType] = useState('business');
  const [sheetUnlockKey, setSheetUnlockKey] = useState('');
  const [isUnlockingSheet, setIsUnlockingSheet] = useState(false);

  // New Product Form State
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [prodTitle, setProdTitle] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState('tools');
  const [prodCondition, setProdCondition] = useState('Like New');
  const [prodImage, setProdImage] = useState('');
  const [prodSeller, setProdSeller] = useState('');
  const [prodContact, setProdContact] = useState('');
  const [prodLocation, setProdLocation] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [editingGoodsId, setEditingGoodsId] = useState(null);
  const [editGoodsForm, setEditGoodsForm] = useState(null);

  // New Ad Banner Form State
  const [isAddAdOpen, setIsAddAdOpen] = useState(false);
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adSponsorName, setAdSponsorName] = useState('');
  const [adImage, setAdImage] = useState('');
  const [adDiscountCode, setAdDiscountCode] = useState('');

  // Cloudinary Storage Settings & Purge State
  const [cldApiKey, setCldApiKey] = useState(() => getStoredCloudinaryCredentials().apiKey);
  const [cldApiSecret, setCldApiSecret] = useState(() => getStoredCloudinaryCredentials().apiSecret);
  const [cldSavedNotice, setCldSavedNotice] = useState(false);
  const [isPurgingExpired, setIsPurgingExpired] = useState(false);
  const [purgeNotice, setPurgeNotice] = useState(null);
  const [showCloudinarySettings, setShowCloudinarySettings] = useState(false);

  const expiredGoodsCount = goods.filter(isProductExpired).length;

  const handleSaveCldCredentials = (e) => {
    e.preventDefault();
    saveStoredCloudinaryCredentials(cldApiKey, cldApiSecret);
    setCldSavedNotice(true);
    setTimeout(() => setCldSavedNotice(false), 3000);
  };

  const handlePurgeClick = async () => {
    if (!onPurgeExpiredGoods) return;
    if (expiredGoodsCount === 0) {
      setPurgeNotice('✓ All listings are currently active within their 30-day window!');
      setTimeout(() => setPurgeNotice(null), 3500);
      return;
    }
    if (!window.confirm(`Are you sure you want to purge ${expiredGoodsCount} expired product(s)? This will remove them and delete their hosted images from Cloudinary to free space.`)) {
      return;
    }
    setIsPurgingExpired(true);
    try {
      const purged = await onPurgeExpiredGoods();
      setPurgeNotice(`✓ Successfully purged ${purged} expired product(s) and freed Cloudinary storage!`);
    } catch (err) {
      setPurgeNotice(`Purge finished: ${err?.message || 'Done'}`);
    } finally {
      setIsPurgingExpired(false);
      setTimeout(() => setPurgeNotice(null), 5000);
    }
  };

  if (!isOpen) return null;

  // Revenue math: $500 per business subscriber
  const businessCount = users.filter(u => u.userType === 'business').length;
  const estimatedMonthlyRevenue = businessCount * 500;

  // Commit changes to GitHub Repository
  const handleDeployToGitHub = async () => {
    if (!ghOwner || !ghRepo || !ghToken) {
      setDeployStatus({ type: 'error', message: 'Please enter GitHub Username, Repo Name, and Personal Access Token.' });
      return;
    }

    setIsDeploying(true);
    setDeployStatus({ type: 'info', message: 'Connecting to GitHub REST API and building commit...' });

    try {
      const fullSiteData = {
        updatedAt: new Date().toISOString(),
        GOODS_CATEGORIES,
        TRADE_CATEGORIES: tradeCategories,
        users,
        goods,
        tradesmen,
        ads
      };

      await commitDataToGitHub({
        owner: ghOwner,
        repo: ghRepo,
        token: ghToken,
        filePath: 'src/data/initialData.json',
        data: fullSiteData,
        commitMessage: `admin: update Vekyd marketplace users (${users.length}), products (${goods.length}), and sponsor ads (${ads.length})`
      });

      setDeployStatus({
        type: 'success',
        message: `✓ Successfully committed changes to GitHub repository "${ghOwner}/${ghRepo}"! GitHub Pages/Netlify will auto-deploy the updated live site for all users in ~30 seconds.`
      });
    } catch (err) {
      setDeployStatus({
        type: 'error',
        message: `Deployment Error: ${err.message}`
      });
    } finally {
      setIsDeploying(false);
    }
  };

  // Download updated JSON data
  const handleDownloadJSON = () => {
    const fullSiteData = {
      updatedAt: new Date().toISOString(),
      GOODS_CATEGORIES,
      TRADE_CATEGORIES: tradeCategories,
      users,
      goods,
      tradesmen,
      ads
    };
    const blob = new Blob([JSON.stringify(fullSiteData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vekyd_site_data_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail) return;

    const createdUser = {
      id: `u-${Date.now()}`,
      name: newUserName,
      email: newUserEmail,
      userType: newUserType,
      role: newUserType === 'business' ? 'Pro Business Member (₹500/mo)' : newUserType === 'general' ? 'General Seller' : 'Skilled Trade Pro',
      subscriptionExpiresAt: newUserType === 'business' ? Date.now() + 30 * 24 * 60 * 60 * 1000 : null,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      registeredDate: new Date().toISOString().split('T')[0]
    };

    onAddUser(createdUser);
    setIsAddUserOpen(false);
    setNewUserName('');
    setNewUserEmail('');
  };

  const handleCreateProduct = (e) => {
    e.preventDefault();
    if (!prodTitle || !prodPrice) return;

    const newItem = {
      id: `g-${Date.now()}`,
      title: prodTitle,
      price: Number(prodPrice),
      originalPrice: Number(prodPrice) * 1.2,
      category: prodCategory,
      condition: prodCondition,
      image: prodImage || 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=800',
      sellerId: 'admin-1',
      sellerName: prodSeller || 'Vekyd Verified Seller',
      sellerType: 'business',
      sellerContact: prodContact || 'sales@vekyd.com',
      location: prodLocation.trim() || 'Local Area',
      description: prodDesc || 'Product added via Vekyd Admin Control Console.',
      createdAt: new Date().toISOString(),
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000
    };

    if (onAddGoods) {
      onAddGoods(newItem);
    }

    setIsAddProductOpen(false);
    setProdTitle('');
    setProdPrice('');
    setProdImage('');
    setProdSeller('');
    setProdContact('');
    setProdLocation('');
    setProdDesc('');
  };

  const startEditingGoods = (item) => {
    setEditingGoodsId(item.id);
    setEditGoodsForm({
      title: item.title || '',
      price: item.price ?? '',
      category: item.category || 'tools',
      condition: item.condition || 'Like New',
      location: item.location || '',
      description: item.description || '',
      image: item.image || ''
    });
  };

  const cancelEditingGoods = () => {
    setEditingGoodsId(null);
    setEditGoodsForm(null);
  };

  const saveEditingGoods = (item) => {
    if (!editGoodsForm || !editGoodsForm.title.trim() || editGoodsForm.price === '') return;

    onUpdateGoods({
      ...item,
      ...editGoodsForm,
      title: editGoodsForm.title.trim(),
      price: Number(editGoodsForm.price),
      location: editGoodsForm.location.trim() || 'Local Area',
      description: editGoodsForm.description.trim(),
      image: editGoodsForm.image.trim() || item.image
    });
    cancelEditingGoods();
  };

  const handleCreateAd = (e) => {
    e.preventDefault();
    if (!adTitle || !adSponsorName) return;

    const newAd = {
      id: `ad-${Date.now()}`,
      title: adTitle,
      subtitle: adSubtitle || 'Featured Business Partner',
      image: adImage || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=1200',
      sponsorName: adSponsorName,
      sponsorTier: 'Verified Business ($500/mo)',
      commissionTag: 'Platform Commission Partner',
      ctaText: 'Visit the Sponsor',
      discountCode: adDiscountCode || 'DEAL10',
      clicks: 0
    };

    onAddAd(newAd);
    setIsAddAdOpen(false);
    setAdTitle('');
    setAdSubtitle('');
    setAdSponsorName('');
  };

  // Filtered Users
  const filteredUsers = users.filter(u => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.cityState || '').toLowerCase().includes(q) ||
      (u.country || '').toLowerCase().includes(q) ||
      (u.userType || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="glass-card w-full max-w-5xl bg-slate-900 border border-indigo-500/30 rounded-3xl p-6 relative max-h-[92vh] overflow-y-auto shadow-2xl">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-indigo-600/30 text-indigo-300 border border-indigo-500/40">
              <ShieldCheck className="w-7 h-7 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-extrabold text-white">Vekyd Admin Control Console</h2>
                <span className="badge badge-rose text-[10px]">Site Owner Portal</span>
              </div>
              <p className="text-xs text-gray-400">Manage users, 30-day listing timers, ₹500/mo subscriptions &amp; GitHub live deployment</p>
            </div>
          </div>

          {/* Revenue Stat Widget */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-950 border border-emerald-500/30">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-gray-400 uppercase font-bold block">Est. Monthly Ad &amp; Sub Revenue</span>
              <span className="text-lg font-extrabold text-emerald-400">₹{estimatedMonthlyRevenue} <span className="text-xs text-gray-400 font-normal">/mo</span></span>
            </div>
          </div>
        </div>

        {/* Console Nav Tabs */}
        <div className="flex items-center gap-2 mb-6 border-b border-white/10 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'users'
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>User Accounts ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('listings')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'listings'
                ? 'bg-cyan-600 text-white shadow-lg'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Listings &amp; 30d Timers ({goods.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('trades')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'trades'
                ? 'bg-purple-600 text-white shadow-lg'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Trades &amp; Skills ({tradesmen.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('ads')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'ads'
                ? 'bg-amber-600 text-white shadow-lg'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Ad Banners &amp; Commissions ({ads.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'analytics'
                ? 'bg-rose-600 text-white shadow-lg'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            <Globe2 className="w-4 h-4 text-rose-300" />
            <span>Visitor Traffic &amp; IP Logs ({visitorLogs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('github')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              activeTab === 'github'
                ? 'bg-emerald-600 text-white shadow-lg'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            <Globe className="w-4 h-4 text-cyan-300" />
            <span>GitHub Live Sync &amp; Host</span>
          </button>
        </div>

        {/* TAB 4: GITHUB LIVE DEPLOYMENT & AUTO-SYNC */}
        {activeTab === 'github' && (
          <div className="space-y-6 animate-fade-in">
            
            <div className="p-5 rounded-2xl bg-slate-950 border border-emerald-500/30">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">GitHub Pages Live Sync Engine</h3>
                  <p className="text-xs text-gray-400">Commit admin modifications directly to your GitHub repository. GitHub Pages will auto-deploy the site live for everyone in ~30s!</p>
                </div>
              </div>

              {/* Input Configuration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="label text-xs">GitHub Username / Owner</label>
                  <input
                    type="text"
                    placeholder="e.g., your-username"
                    value={ghOwner}
                    onChange={(e) => setGhOwner(e.target.value)}
                    className="input-field text-xs bg-slate-900 border-white/10"
                  />
                </div>

                <div>
                  <label className="label text-xs">Repository Name</label>
                  <input
                    type="text"
                    placeholder="e.g., vekyd-marketplace"
                    value={ghRepo}
                    onChange={(e) => setGhRepo(e.target.value)}
                    className="input-field text-xs bg-slate-900 border-white/10"
                  />
                </div>

                <div>
                  <label className="label text-xs flex items-center justify-between">
                    <span>Personal Access Token (PAT)</span>
                    <a
                      href="https://github.com/settings/tokens"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-cyan-400 hover:underline"
                    >
                      Get Token ↗
                    </a>
                  </label>
                  <input
                    type="password"
                    placeholder="ghp_..."
                    value={ghToken}
                    onChange={(e) => setGhToken(e.target.value)}
                    className="input-field text-xs bg-slate-900 border-amber-500/40 text-amber-200"
                  />
                  <p className="mt-1.5 text-[10px] text-gray-500">Saved in browser for automatic background pushes when users post or register.</p>
                </div>
              </div>

              {/* Instant Auto-Sync Switch */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-indigo-500/30 mb-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Instant Auto-Push on Registration &amp; Postings</h4>
                    <p className="text-[11px] text-gray-400">Automatically push to GitHub whenever someone registers, signs up as craftsman/labor, posts items, or upgrades to ₹500/mo business membership.</p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={autoPush}
                    onChange={(e) => setAutoPush(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>

              {/* Status Banner */}
              {deployStatus && (
                <div className={`p-4 rounded-xl text-xs font-bold mb-4 border flex items-center gap-2 ${
                  deployStatus.type === 'success' 
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                    : deployStatus.type === 'error'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                }`}>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{deployStatus.message}</span>
                </div>
              )}

              {/* Google Sheets Sync Status */}
              {sheetsSyncMsg && (
                <div className={`p-4 rounded-xl text-xs font-bold mb-4 border flex items-center gap-2 ${
                  sheetsSyncMsg.type === 'success' 
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                    : sheetsSyncMsg.type === 'error'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                }`}>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{sheetsSyncMsg.message}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleDownloadJSON}
                    className="btn btn-secondary text-xs font-bold py-2.5 px-4 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Backup JSON File</span>
                  </button>

                  <button
                    onClick={handleSyncGoodsToSheets}
                    disabled={isSyncingSheets}
                    className="btn bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 px-4 flex items-center gap-2 border border-indigo-400/30 shadow-lg shadow-indigo-600/30"
                  >
                    <HardDrive className="w-4 h-4 text-cyan-300" />
                    <span>{isSyncingSheets ? 'Syncing to Google Sheets...' : 'Sync Products to Google Sheets'}</span>
                  </button>
                </div>

                <button
                  onClick={handleDeployToGitHub}
                  disabled={isDeploying}
                  className="btn btn-emerald text-xs font-extrabold py-2.5 px-6 shadow-lg shadow-emerald-500/30 flex items-center gap-2"
                >
                  {isDeploying ? (
                    <span>Committing to GitHub...</span>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Commit to GitHub &amp; Auto-Deploy Live Site</span>
                    </>
                  )}
                </button>
              </div>

            </div>

            {/* Admin Google OAuth Settings */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-2">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span>Admin Google Sign-In Configuration ({ADMIN_GOOGLE_EMAILS.join(', ')})</span>
              </h4>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
                  value={googleClientId}
                  onChange={(e) => {
                    setGoogleClientId(e.target.value);
                    saveGoogleClientId(e.target.value);
                  }}
                  className="input-field text-xs bg-slate-900 border-white/15 flex-1"
                />
              </div>
              <p className="text-[10px] text-gray-400">
                Used by Admin Google Sign-In ({ADMIN_GOOGLE_EMAILS.join(', ')}). Can also be set via <code className="text-cyan-300">VITE_GOOGLE_CLIENT_ID</code> in Netlify environment variables.
              </p>
            </div>

            {/* Workflow Guide */}
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-gray-300 space-y-2">
              <h4 className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Key className="w-4 h-4 text-amber-400" />
                How Live GitHub Sync Works for Vekyd
              </h4>
              <ol className="list-decimal list-inside space-y-1 text-gray-300 leading-relaxed">
                <li>When you add/delete users, renew 30-day listings, or add $500/mo business ads in the Admin Panel, click <strong>"Commit to GitHub &amp; Auto-Deploy"</strong> above.</li>
                <li>The Admin Console connects securely to GitHub API and updates <code className="text-cyan-300 font-mono">src/data/initialData.json</code> in your repository.</li>
                <li>GitHub Pages (or Netlify / Vercel) automatically rebuilds the site in ~30s so all visitors globally see the updated listings!</li>
              </ol>
            </div>

          </div>
        )}

        {/* TAB 1: USER MANAGEMENT */}
        {activeTab === 'users' && (
          <div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search user accounts by name, email, or role..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="input-field text-xs pl-9 py-2 bg-slate-950"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onSyncGoogleSheets && (
                  <button
                    type="button"
                    onClick={() => onSyncGoogleSheets(false)}
                    className="btn bg-emerald-600 hover:bg-emerald-500 text-white text-xs py-2 px-3 font-bold flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
                    title="Fetch latest registered users from Google Sheet"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Sync Google Sheet</span>
                  </button>
                )}

                <button
                  onClick={() => setIsAddUserOpen(true)}
                  className="btn btn-primary text-xs py-2 px-4 font-bold shrink-0"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add New User</span>
                </button>
              </div>
            </div>

            {/* Sheet Auth Key Banner when Google Sign-In is used before Code_gs.txt redeployment */}
            {sheetAuthRequired && onSyncGoogleSheets && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!sheetUnlockKey.trim()) return;
                  setIsUnlockingSheet(true);
                  await onSyncGoogleSheets(false, sheetUnlockKey.trim());
                  setIsUnlockingSheet(false);
                }}
                className="p-3.5 mb-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in"
              >
                <div className="text-xs text-amber-200">
                  <strong className="block text-amber-300">Sync Registered Users from Google Sheet</strong>
                  <span className="text-[11px] text-gray-300">
                    Enter your Google Sheet Admin Password once to load existing sheet users (or redeploy updated <code className="text-cyan-300">Code_gs.txt</code>).
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="password"
                    placeholder="Sheet Admin Password..."
                    value={sheetUnlockKey}
                    onChange={(e) => setSheetUnlockKey(e.target.value)}
                    className="input-field text-xs py-1.5 bg-slate-950 border-amber-500/40 w-44"
                  />
                  <button
                    type="submit"
                    disabled={isUnlockingSheet || !sheetUnlockKey.trim()}
                    className="btn btn-warm text-xs py-1.5 px-3 font-bold shrink-0 disabled:opacity-50"
                  >
                    {isUnlockingSheet ? 'Syncing...' : 'Load Users'}
                  </button>
                </div>
              </form>
            )}

            {/* Add User Form */}
            {isAddUserOpen && (
              <form onSubmit={handleCreateUser} className="p-4 mb-4 rounded-2xl bg-white/5 border border-indigo-500/30 space-y-3 animate-fade-in">
                <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Create User Account</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="User Full Name"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="input-field text-xs"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="input-field text-xs"
                  />
                  <select
                    value={newUserType}
                    onChange={(e) => setNewUserType(e.target.value)}
                    className="input-field text-xs bg-slate-950 text-white font-bold"
                  >
                    <option value="general">General Seller (1 Item Max / 30 Days)</option>
                    <option value="business">Business User (₹500/mo Sub - Unlimited Items)</option>
                    <option value="tradesman">Skilled Trade Professional</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setIsAddUserOpen(false)} className="btn btn-secondary text-xs py-1.5">Cancel</button>
                  <button type="submit" className="btn btn-primary text-xs py-1.5 font-bold">Save User Account</button>
                </div>
              </form>
            )}

            {/* Users Table */}
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-950">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-white/5 text-gray-400 font-bold uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">User</th>
                    <th className="p-3">Account Tier</th>
                    <th className="p-3">30-Day Sub Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={u.avatar}
                            alt={u.name}
                            onError={(e) => handleImageError(e, DEFAULT_AVATAR_FALLBACK)}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div>
                            <span className="font-bold text-white block">{u.name}</span>
                            {u.email && <span className="text-[11px] text-gray-400 block">{u.email}</span>}
                            {u.phone && (
                              <span className="text-[11px] text-cyan-300 block">
                                {u.countryCode || ''} {u.phone}
                              </span>
                            )}
                            {(u.cityState || u.country) && (
                              <span className="text-[10px] text-gray-400 block">
                                {[u.cityState, u.country].filter(Boolean).join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`badge ${
                          u.userType === 'admin' ? 'badge-rose' :
                          u.userType === 'business' ? 'badge-amber' :
                          u.userType === 'tradesman' ? 'badge-cyan' : 'badge-indigo'
                        }`}>
                          {u.userType === 'business' ? 'Business (₹500/mo)' : u.userType.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3">
                        {u.userType === 'business' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Active ₹500/mo Sub
                          </span>
                        ) : u.userType === 'general' ? (
                          <span className="text-gray-400">1 Item / 30-Day Limit</span>
                        ) : (
                          <span className="text-cyan-400 font-medium">Trade Professional</span>
                        )}
                      </td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          onClick={() => onToggleBusinessTier(u.id)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-bold transition-all"
                        >
                          {u.userType === 'business' ? 'Downgrade to General' : 'Upgrade to Business (₹500)'}
                        </button>
                        {u.userType !== 'admin' && (
                          <button
                            onClick={() => onDeleteUser(u.id)}
                            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-all"
                            title="Delete User"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: LISTINGS CONTROL & 30-DAY TIMERS */}
        {activeTab === 'listings' && (
          <div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">Product Listings &amp; 30-Day Timers</h4>
                <p className="text-xs text-gray-400">Products are kept max 30 days. Auto-purged on expiry or on demand.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCloudinarySettings(!showCloudinarySettings)}
                  className="btn btn-secondary text-xs py-2 px-3 font-bold shrink-0 flex items-center gap-1.5"
                  title="Configure Cloudinary API Keys for Cloud Storage Deletion"
                >
                  <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Cloudinary Storage</span>
                </button>

                <button
                  type="button"
                  onClick={handlePurgeClick}
                  disabled={isPurgingExpired}
                  className={`btn text-xs py-2 px-3 font-bold shrink-0 flex items-center gap-1.5 transition-all ${
                    expiredGoodsCount > 0
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-500/25'
                      : 'bg-white/10 hover:bg-white/15 text-gray-300'
                  }`}
                  title="Remove all products older than 30 days and clean up Cloudinary assets"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                  <span>{isPurgingExpired ? 'Purging...' : 'Purge Expired (>30d)'}</span>
                  {expiredGoodsCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full bg-black/40 text-rose-200 text-[10px]">
                      {expiredGoodsCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setIsAddProductOpen(!isAddProductOpen)}
                  className="btn btn-primary text-xs py-2 px-4 font-bold shrink-0 flex items-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>+ Add Real Product</span>
                </button>
              </div>
            </div>

            {/* Purge Notification Banner */}
            {purgeNotice && (
              <div className="p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2 animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{purgeNotice}</span>
              </div>
            )}

            {/* Cloudinary Storage Settings Form */}
            {showCloudinarySettings && (
              <div className="p-4 mb-4 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-3 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-cyan-400" />
                    <h5 className="text-xs font-bold text-white uppercase tracking-wider">Cloudinary Cloud Storage &amp; Space Reclaim</h5>
                  </div>
                  <span className="badge badge-cyan text-[10px]">Auto-Purge Active</span>
                </div>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  When products expire (&gt;30 days) or are deleted, their hosted images are permanently purged from Cloudinary to free up your storage account quota.
                  Unsigned uploads automatically delete via saved upload tokens (<code className="text-cyan-300 font-mono">delete_token</code>).
                  Optionally configure your Cloudinary API credentials below to enable signed API image destruction.
                </p>

                <form onSubmit={handleSaveCldCredentials} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="label text-[11px]">Cloudinary API Key (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g., 123456789012345"
                      value={cldApiKey}
                      onChange={(e) => setCldApiKey(e.target.value)}
                      className="input-field text-xs bg-slate-900 border-white/10"
                    />
                  </div>
                  <div>
                    <label className="label text-[11px]">Cloudinary API Secret (Optional)</label>
                    <input
                      type="password"
                      placeholder="e.g., aBcDeFgHiJkLmNoPqRsTuVwXyZ"
                      value={cldApiSecret}
                      onChange={(e) => setCldApiSecret(e.target.value)}
                      className="input-field text-xs bg-slate-900 border-white/10"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-between pt-1">
                    {cldSavedNotice ? (
                      <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Credentials saved locally!
                      </span>
                    ) : <span />}
                    <button type="submit" className="btn btn-secondary text-xs py-1.5 px-3 font-bold">
                      Save Cloudinary Credentials
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Form for adding a new product */}
            {isAddProductOpen && (
              <form onSubmit={handleCreateProduct} className="p-4 mb-4 rounded-2xl bg-white/5 border border-indigo-500/30 space-y-3 animate-fade-in">
                <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Add New Product for Sale</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="label text-xs">Product Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., DeWalt 20V Cordless Drill Combo"
                      value={prodTitle}
                      onChange={(e) => setProdTitle(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                  <div>
                    <label className="label text-xs">Price (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g., 185"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                  <div>
                    <label className="label text-xs">Category *</label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      className="input-field text-xs bg-slate-950 text-white font-bold"
                    >
                      {GOODS_CATEGORIES.filter(c => c.id !== 'all').map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="label text-xs">Condition</label>
                    <select
                      value={prodCondition}
                      onChange={(e) => setProdCondition(e.target.value)}
                      className="input-field text-xs bg-slate-950 text-white font-bold"
                    >
                      <option value="Brand New / Fresh">Brand New / Fresh Pantry</option>
                      <option value="Like New">Like New</option>
                      <option value="Excellent">Excellent</option>
                      <option value="Good">Good</option>
                      <option value="Fair">Fair</option>
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Seller Name</label>
                    <input
                      type="text"
                      placeholder="e.g., Apex Hardware & Supply"
                      value={prodSeller}
                      onChange={(e) => setProdSeller(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                  <div>
                    <label className="label text-xs">Contact Email / Phone</label>
                    <input
                      type="text"
                      placeholder="e.g., (555) 019-2831"
                      value={prodContact}
                      onChange={(e) => setProdContact(e.target.value)}
                      className="input-field text-xs"
                    />
                  </div>
                </div>

                <ImageUploader
                  value={prodImage}
                  onChange={setProdImage}
                  label="Product Photo"
                  helpText="Upload from phone gallery, camera, or PC"
                  fallbackType={DEFAULT_PRODUCT_FALLBACK}
                />

                <div>
                  <label className="label text-xs">Description &amp; Location</label>
                  <textarea
                    rows={2}
                    placeholder="Provide details on product condition, specs, location, and delivery..."
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    className="input-field text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setIsAddProductOpen(false)} className="btn btn-secondary text-xs py-1.5">Cancel</button>
                  <button type="submit" className="btn btn-primary text-xs py-1.5 font-bold">Publish Product Listing</button>
                </div>
              </form>
            )}
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-950">
              <table className="w-full text-left text-xs text-gray-300">
                <thead className="bg-white/5 text-gray-400 font-bold uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">Seller</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">30-Day Expiry Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {goods.map((item) => {
                    const daysLeft = getProductDaysLeft(item);
                    const isExpired = isProductExpired(item);

                    return (
                      <React.Fragment key={item.id}>
                        <tr className="hover:bg-white/5 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image}
                                alt={item.title}
                                onError={(e) => handleImageError(e, DEFAULT_PRODUCT_FALLBACK)}
                                className="w-10 h-10 rounded-xl object-cover"
                              />
                              <div className="max-w-xs">
                                <span className="font-bold text-white block truncate">{item.title}</span>
                                <span className="text-[10px] text-indigo-400 uppercase font-semibold">{item.category}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-white block">{item.sellerName}</span>
                            <span className={`text-[10px] ${item.sellerType === 'business' ? 'text-amber-400 font-bold' : 'text-gray-400'}`}>
                              {item.sellerType === 'business' ? 'Verified Business' : 'General Seller'}
                            </span>
                          </td>
                          <td className="p-3 font-extrabold text-white">₹{item.price}</td>
                          <td className="p-3">
                            {isExpired ? (
                              <span className="badge badge-rose flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                EXPIRED
                              </span>
                            ) : (
                              <span className="badge badge-cyan">
                                Expires in {daysLeft} Days
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              onClick={() => startEditingGoods(item)}
                              className="p-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 transition-all"
                              title="Edit Listing"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onRenewGoodsExpiry(item.id)}
                              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 font-bold transition-all"
                              title="Reset 30-Day Timer"
                            >
                              <RotateCcw className="w-3 h-3 inline mr-1" />
                              +30 Days
                            </button>
                            <button
                              onClick={() => onDeleteGoods(item.id)}
                              className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-all"
                              title="Remove Listing"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                        {editingGoodsId === item.id && editGoodsForm && (
                          <tr>
                            <td colSpan="5" className="p-4 bg-indigo-500/5 border-y border-indigo-500/20">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div>
                                  <label className="label text-xs">Product Title</label>
                                  <input
                                    value={editGoodsForm.title}
                                    onChange={(e) => setEditGoodsForm({ ...editGoodsForm, title: e.target.value })}
                                    className="input-field text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="label text-xs">Price (₹)</label>
                                  <input
                                    type="number"
                                    value={editGoodsForm.price}
                                    onChange={(e) => setEditGoodsForm({ ...editGoodsForm, price: e.target.value })}
                                    className="input-field text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="label text-xs">Location</label>
                                  <input
                                    value={editGoodsForm.location}
                                    onChange={(e) => setEditGoodsForm({ ...editGoodsForm, location: e.target.value })}
                                    placeholder="e.g., Nashik, MH"
                                    className="input-field text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="label text-xs">Category</label>
                                  <select
                                    value={editGoodsForm.category}
                                    onChange={(e) => setEditGoodsForm({ ...editGoodsForm, category: e.target.value })}
                                    className="input-field text-xs bg-slate-950 text-white font-bold"
                                  >
                                    {GOODS_CATEGORIES.filter(c => c.id !== 'all').map((cat) => (
                                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="label text-xs">Condition</label>
                                  <select
                                    value={editGoodsForm.condition}
                                    onChange={(e) => setEditGoodsForm({ ...editGoodsForm, condition: e.target.value })}
                                    className="input-field text-xs bg-slate-950 text-white font-bold"
                                  >
                                    <option value="Brand New / Fresh">Brand New / Fresh Pantry</option>
                                    <option value="Like New">Like New</option>
                                    <option value="Excellent">Excellent</option>
                                    <option value="Good">Good</option>
                                    <option value="Fair">Fair</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="label text-xs">Image URL</label>
                                  <input
                                    value={editGoodsForm.image}
                                    onChange={(e) => setEditGoodsForm({ ...editGoodsForm, image: e.target.value })}
                                    className="input-field text-xs"
                                  />
                                </div>
                                <div className="sm:col-span-2 lg:col-span-3">
                                  <label className="label text-xs">Description</label>
                                  <textarea
                                    rows={2}
                                    value={editGoodsForm.description}
                                    onChange={(e) => setEditGoodsForm({ ...editGoodsForm, description: e.target.value })}
                                    className="input-field text-xs"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-2 mt-3">
                                <button onClick={cancelEditingGoods} className="btn btn-secondary text-xs py-1.5">Cancel</button>
                                <button onClick={() => saveEditingGoods(item)} className="btn btn-primary text-xs py-1.5 font-bold">
                                  <Save className="w-3.5 h-3.5" />
                                  Save Changes
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: AD BANNERS & MONETIZATION */}
        {activeTab === 'ads' && (
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Active Sponsored Business Ad Banners</h4>
              <button
                onClick={() => setIsAddAdOpen(true)}
                className="btn btn-warm text-xs py-2 px-4 font-bold"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create New Sponsor Ad (₹500/mo)</span>
              </button>
            </div>

            {/* Create Ad Form */}
            {isAddAdOpen && (
              <form onSubmit={handleCreateAd} className="p-4 mb-4 rounded-2xl bg-white/5 border border-amber-500/30 space-y-3 animate-fade-in">
                <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">New Business Sponsor Ad Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Ad Headline Title"
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    className="input-field text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Sponsor Business Name"
                    value={adSponsorName}
                    onChange={(e) => setAdSponsorName(e.target.value)}
                    className="input-field text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Subtitle Offer Details"
                    value={adSubtitle}
                    onChange={(e) => setAdSubtitle(e.target.value)}
                    className="input-field text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Discount Promo Code (e.g. APEX15)"
                    value={adDiscountCode}
                    onChange={(e) => setAdDiscountCode(e.target.value)}
                    className="input-field text-xs"
                  />
                </div>
                <ImageUploader
                  value={adImage}
                  onChange={setAdImage}
                  label="Banner Image"
                  helpText="Upload banner from phone/PC or paste URL"
                  fallbackType={DEFAULT_AD_FALLBACK}
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setIsAddAdOpen(false)} className="btn btn-secondary text-xs py-1.5">Cancel</button>
                  <button type="submit" className="btn btn-warm text-xs py-1.5 font-bold">Publish Business Ad</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ads.map((ad) => (
                <div key={ad.id} className="p-4 rounded-2xl bg-slate-950 border border-white/10 flex flex-col justify-between">
                  <div>
                    <img
                      src={ad.image}
                      alt={ad.title}
                      onError={(e) => handleImageError(e, DEFAULT_AD_FALLBACK)}
                      className="w-full h-32 object-cover rounded-xl mb-3"
                    />
                    <span className="badge badge-amber text-[10px] mb-2">{ad.sponsorName}</span>
                    <h4 className="text-sm font-bold text-white mb-1">{ad.title}</h4>
                    <p className="text-xs text-gray-400 mb-3">{ad.subtitle}</p>
                    <div className="flex items-center justify-between text-xs text-emerald-400 font-bold">
                      <span>Recorded Clicks: {ad.clicks}</span>
                      <span className="text-amber-300">Revenue: ₹500/mo</span>
                    </div>
                  </div>
                  <div className="pt-3 mt-3 border-t border-white/10 flex justify-end">
                    <button
                      onClick={() => onDeleteAd(ad.id)}
                      className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-xs font-bold"
                    >
                      Delete Ad Banner
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* TAB: TRADE SPECIALISTS & SKILLS MANAGEMENT */}
        {activeTab === 'trades' && (
          <div className="space-y-6 animate-fade-in">
            <div className="p-5 rounded-2xl bg-slate-950 border border-purple-500/30">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    <Wrench className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Trade Specialists, Skills &amp; Craftsmen ({tradesmen.length})</h3>
                    <p className="text-xs text-gray-400">Manage registered technicians, craftsmen, and skills directory listings across Google Sheets &amp; all devices</p>
                  </div>
                </div>

                <div className="w-full sm:w-72 relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search by name, trade or skill..."
                    value={tradeSearch}
                    onChange={(e) => setTradeSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-purple-400"
                  />
                </div>
              </div>
            </div>

            {/* Tradesmen Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tradesmen
                .filter(pro => {
                  if (!tradeSearch.trim()) return true;
                  const q = tradeSearch.toLowerCase();
                  return (
                    pro.name?.toLowerCase().includes(q) ||
                    pro.tradeCategory?.toLowerCase().includes(q) ||
                    pro.title?.toLowerCase().includes(q) ||
                    pro.location?.toLowerCase().includes(q) ||
                    (pro.skills && pro.skills.some(s => s.toLowerCase().includes(q)))
                  );
                })
                .map(pro => (
                  <div key={pro.id} className="p-4 rounded-2xl bg-slate-950 border border-white/10 hover:border-purple-500/30 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-start gap-3 mb-3">
                        <img
                          src={pro.avatar}
                          alt={pro.name}
                          onError={(e) => handleImageError(e, DEFAULT_AVATAR_FALLBACK)}
                          className="w-12 h-12 rounded-xl object-cover border border-purple-400/40"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-white truncate">{pro.name}</h4>
                          <span className="inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 mb-1">
                            {pro.tradeCategory}
                          </span>
                          <p className="text-xs text-gray-400 truncate">{pro.title}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-300 mb-2 py-1.5 px-2.5 rounded-lg bg-white/5">
                        <span className="font-bold text-white">₹{pro.hourlyRate}/hr</span>
                        <span className="text-amber-400 font-semibold">★ {pro.rating} ({pro.reviewCount} reviews)</span>
                      </div>

                      <div className="text-[11px] text-gray-400 space-y-1 mb-3">
                        {pro.phone && <div>📞 {pro.phone}</div>}
                        {pro.email && <div className="truncate">✉️ {pro.email}</div>}
                        {pro.location && <div>📍 {pro.location}</div>}
                      </div>

                      {pro.skills && pro.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {pro.skills.slice(0, 3).map((s, idx) => (
                            <span key={idx} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-gray-300 border border-white/5">
                              {s}
                            </span>
                          ))}
                          {pro.skills.length > 3 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 font-bold">
                              +{pro.skills.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/10 flex justify-end">
                      {onDeleteTradesman && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete "${pro.name}" (${pro.tradeCategory})? This will remove the listing across all devices and Google Sheets.`)) {
                              onDeleteTradesman(pro.id);
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white text-xs font-bold transition-colors flex items-center gap-1.5 border border-rose-500/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Profile</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* TAB 5: VISITOR ANALYTICS & IP LOCATION LOGS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6 animate-fade-in">
            
            <div className="p-5 rounded-2xl bg-slate-950 border border-rose-500/30">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                    <Globe2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Live Visitor IP &amp; Geolocation Logs</h3>
                    <p className="text-xs text-gray-400">Track real-time visitor IP addresses, cities, countries, device types &amp; access timestamps</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
                  <Activity className="w-4 h-4 animate-pulse text-rose-400" />
                  <span>Real-Time Visitor Tracking Active</span>
                </div>
              </div>
            </div>

            {/* Summary Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-white/10">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Total Visited Sessions</span>
                <span className="text-2xl font-extrabold text-rose-400">{visitorLogs.length}</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-white/10">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Unique Cities / Regions</span>
                <span className="text-2xl font-extrabold text-cyan-400">
                  {new Set(visitorLogs.map(l => l.city)).size} Cities
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-white/10">
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Primary Country</span>
                <span className="text-2xl font-extrabold text-emerald-400">
                  {visitorLogs[0] ? `${visitorLogs[0].country} 🇮🇳` : 'India 🇮🇳'}
                </span>
              </div>
            </div>

            {/* IP Logs Table */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-white/10 overflow-x-auto">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-cyan-400" />
                  <span>Detailed Visitor IP &amp; Access History Log</span>
                </h4>
                <span className="text-[11px] text-gray-400 font-mono">Recorded Live</span>
              </div>

              {visitorLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs">
                  No visitor IP logs recorded yet. Visit the site once to log your session IP!
                </div>
              ) : (
                <table className="w-full text-left text-xs text-gray-300">
                  <thead className="bg-white/5 text-gray-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">IP Address</th>
                      <th className="p-3">City &amp; State</th>
                      <th className="p-3">Country</th>
                      <th className="p-3">Device Type</th>
                      <th className="p-3">Network / ISP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {visitorLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-white/5 transition-colors">
                        <td className="p-3 font-mono text-[11px] text-gray-400">{log.timestamp}</td>
                        <td className="p-3 font-mono font-bold text-amber-300">{log.ip}</td>
                        <td className="p-3 font-semibold text-white">{log.city}, {log.region}</td>
                        <td className="p-3 font-bold text-cyan-300">{log.country}</td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            log.device.includes('Mobile')
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                          }`}>
                            {log.device.includes('Mobile') ? <Smartphone className="w-3 h-3" /> : <Laptop className="w-3 h-3" />}
                            {log.device}
                          </span>
                        </td>
                        <td className="p-3 text-gray-400 text-[11px] truncate max-w-[150px]">{log.org}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
