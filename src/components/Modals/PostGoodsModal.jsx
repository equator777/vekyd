import React, { useState, useEffect } from 'react';
import { X, Plus, Sparkles, AlertCircle, Building2, Clock, CheckCircle2, UserCheck } from 'lucide-react';
import ProductMediaUploader from '../Common/ProductMediaUploader';
import { GOODS_CATEGORIES } from '../../data/initialData';
import { DEFAULT_AVATAR_FALLBACK } from '../../utils/imageUtils';

export default function PostGoodsModal({
  isOpen,
  onClose,
  onAddGoods,
  currentUser,
  userActiveGoodsCount,
  openAuthModal
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('tools');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState('Like New');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen && currentUser && !location) {
      const userLoc = currentUser.location || [currentUser.cityState, currentUser.country].filter(Boolean).join(', ');
      if (userLoc) setLocation(userLoc);
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  // Enforce General User 1-listing limit rule
  const isGeneralUserLimitReached = currentUser && currentUser.userType === 'general' && userActiveGoodsCount >= 1;

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    if (!currentUser) {
      if (openAuthModal) openAuthModal();
      return;
    }
    if (isGeneralUserLimitReached) return;
    if (!title || !price) {
      setFormError('Please fill in both the Product Title and Price.');
      return;
    }
    if (images.length === 0) {
      setFormError('Please add at least 1 photo for your product.');
      return;
    }

    const now = Date.now();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;

    const newItem = {
      id: `g-custom-${now}`,
      title,
      category,
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : null,
      condition,
      location: location.trim() || 'Local Area',
      sellerName: currentUser.name || 'Registered Member',
      sellerId: currentUser.id,
      sellerType: currentUser.userType || 'general',
      sellerRole: currentUser.role || (currentUser.userType === 'business' ? 'Verified Business' : 'General Seller'),
      sellerRating: 5.0,
      sellerAvatar: currentUser.avatar || DEFAULT_AVATAR_FALLBACK,
      image: images[0] || 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=800',
      images: images.length > 0 ? images : ['https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=800'],
      description: description || 'No detailed description provided.',
      postedDate: 'Just now',
      createdAt: now,
      expiresAt: now + thirtyDays, // 30 Days Expiration Rule
      specifications: [
        '30-Day Listing Validity',
        `Condition: ${condition}`,
        currentUser && currentUser.userType === 'business' ? 'Verified Business Listing' : 'Single Item Listing',
        `${images.length} Photo${images.length > 1 ? 's' : ''} Included`
      ],
      featured: false
    };

    onAddGoods(newItem);
    onClose();
    // Reset form
    setTitle('');
    setPrice('');
    setOriginalPrice('');
    setDescription('');
    setImages([]);
    setFormError('');
  };

  const sampleImages = [
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800',
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=800',
    'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&q=80&w=800',
    'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&q=80&w=800'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="glass-card w-full max-w-xl bg-slate-900 border border-white/15 rounded-t-3xl sm:rounded-3xl p-4 sm:p-6 relative max-h-[94dvh] sm:max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Plus className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">List Product for Sale</h2>
            <p className="text-xs text-gray-400">Listings are valid for 30 days. General users can post 1 item at a time.</p>
          </div>
        </div>

        {/* Require registration to sell */}
        {!currentUser ? (
          <div className="p-5 rounded-2xl bg-indigo-500/15 border border-indigo-500/40 text-indigo-200 text-xs space-y-3 animate-fade-in mb-4">
            <div className="flex items-center gap-2 font-bold text-sm text-indigo-300">
              <AlertCircle className="w-5 h-5 shrink-0 text-indigo-400" />
              <span>Registration Required to Sell</span>
            </div>
            <p className="leading-relaxed">
              Only registered members can list products for sale on the marketplace. Please register an account or log in to create and manage your product listings.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-2 border-t border-indigo-500/20">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (openAuthModal) openAuthModal();
                }}
                className="btn btn-primary text-xs py-2 px-4 font-bold w-full sm:w-auto justify-center"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Register or Log In</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-secondary text-xs py-2 px-4 w-full sm:w-auto justify-center"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : isGeneralUserLimitReached ? (
          <div className="p-5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs space-y-3 animate-fade-in mb-4">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-300">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-400" />
              <span>General User 1-Item Limit Reached</span>
            </div>
            <p className="leading-relaxed">
              As a General User, you currently have <strong>1 active listing</strong> valid for 30 days. General users are limited to 1 single product listing at a time.
            </p>
            <div className="pt-2 flex items-center justify-between border-t border-amber-500/20">
              <span className="font-semibold text-amber-300">Want to sell multiple products or groceries?</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openAuthModal();
                }}
                className="btn btn-warm text-[11px] py-1.5 px-3 font-bold"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Upgrade to Business (₹500/mo)</span>
              </button>
            </div>
          </div>
        ) : (
          /* Normal Form */
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Listing will be active on platform for <strong>30 days</strong> from today.</span>
            </div>

            <div>
              <label className="label">Product Title *</label>
              <input
                type="text"
                required
                placeholder="e.g., Organic Honey Box or DeWalt 20V Drill Kit"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field bg-slate-900 text-white font-bold border border-white/20"
                >
                  {GOODS_CATEGORIES.filter(c => c.id !== 'all').map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-slate-900 text-white py-1">
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="input-field bg-slate-900 text-white font-bold border border-white/20"
                >
                  <option value="Brand New / Fresh" className="bg-slate-900 text-white py-1">Brand New / Fresh Pantry</option>
                  <option value="Like New" className="bg-slate-900 text-white py-1">Like New</option>
                  <option value="Excellent" className="bg-slate-900 text-white py-1">Excellent</option>
                  <option value="Good" className="bg-slate-900 text-white py-1">Good</option>
                  <option value="Fair" className="bg-slate-900 text-white py-1">Fair</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Selling Price (₹) *</label>
                <input
                  type="number"
                  required
                  placeholder="65"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label">Original Price (₹)</label>
                <input
                  type="number"
                  placeholder="95"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label">Location</label>
                <input
                  type="text"
                  placeholder="e.g., Nashik MH, India"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            {/* Form Error Banner */}
            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 animate-fade-in">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Product Photo Uploader (Up to 3 Photos) */}
            <ProductMediaUploader
              images={images}
              onImagesChange={(newImgs) => {
                setImages(newImgs);
                if (newImgs.length > 0) setFormError('');
              }}
              maxImages={3}
              presetImages={sampleImages}
            />

            <div>
              <label className="label">Description &amp; Details</label>
              <textarea
                rows={3}
                placeholder="Describe product condition, expiration dates, contents, or delivery details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-field"
              />
            </div>

            {/* Action buttons */}
            <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-white/10">
              <button type="button" onClick={onClose} className="btn btn-secondary text-xs">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs px-6 py-2.5 font-bold shadow-lg">
                <Sparkles className="w-4 h-4" />
                <span>Publish Listing (30 Days)</span>
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
