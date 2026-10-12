import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Tag,
  MapPin,
  Star,
  Heart,
  ShoppingCart,
  Eye,
  RotateCcw,
  PlusCircle,
  Clock,
  Building2,
  Image as ImageIcon,
  ArrowRight,
  Layers
} from 'lucide-react';
import { GOODS_CATEGORIES } from '../data/initialData';
import { handleImageError, DEFAULT_PRODUCT_FALLBACK, DEFAULT_AVATAR_FALLBACK } from '../utils/imageUtils';

export default function GoodsMarketplace({
  goods,
  onSelectItem,
  onAddToCart,
  favorites,
  onToggleFavorite,
  searchQuery,
  openPostGoodsModal,
  onViewAll
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [maxPrice, setMaxPrice] = useState(1000000);
  const [sortBy, setSortBy] = useState('newest');

  // Multi-filter matching logic
  const filteredGoods = useMemo(() => {
    return goods.filter((item) => {
      // 1. Search Query Matching with comprehensive safe null checks
      if (searchQuery && searchQuery.trim() !== '') {
        const query = searchQuery.trim().toLowerCase();
        const matchesTitle = item.title ? item.title.toLowerCase().includes(query) : false;
        const matchesDesc = item.description ? item.description.toLowerCase().includes(query) : false;
        const matchesSeller = item.sellerName ? item.sellerName.toLowerCase().includes(query) : false;
        const matchesCategory = item.category ? item.category.toLowerCase().includes(query) : false;
        const matchesLocation = item.location ? item.location.toLowerCase().includes(query) : false;
        const matchesCondition = item.condition ? item.condition.toLowerCase().includes(query) : false;
        const matchesSpecs = Array.isArray(item.specifications)
          ? item.specifications.some(s => typeof s === 'string' && s.toLowerCase().includes(query))
          : false;

        if (!matchesTitle && !matchesDesc && !matchesSeller && !matchesCategory && !matchesLocation && !matchesCondition && !matchesSpecs) {
          return false;
        }
      }

      // 2. Category match (only if selectedCategory is not 'all' AND user hasn't typed a search query)
      if (selectedCategory !== 'all') {
        const isCatMatch = item.category === selectedCategory ||
          ((selectedCategory === 'groceries' || selectedCategory === 'food_groceries') &&
           (item.category === 'groceries' || item.category === 'food_groceries' || item.category === 'Food&Groceries' || item.category === 'food-groceries'));
        if (!isCatMatch) {
          if (!searchQuery || searchQuery.trim() === '') return false;
        }
      }

      // 3. Condition match
      if (selectedCondition !== 'all' && item.condition !== selectedCondition) return false;

      // 4. Price match
      if (item.price > maxPrice) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      return 0; // Default order
    });
  }, [goods, selectedCategory, selectedCondition, maxPrice, searchQuery, sortBy]);

  // Keep max 5 items on the homepage marketplace showcase
  const displayedGoods = useMemo(() => {
    return filteredGoods.slice(0, 5);
  }, [filteredGoods]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedCondition('all');
    setSortBy('newest');
  };

  const getConditionBadgeClass = (condition) => {
    switch (condition) {
      case 'Like New': return 'badge-rose';
      case 'Excellent': return 'badge-emerald';
      case 'Good': return 'badge-cyan';
      default: return 'badge-amber';
    }
  };

  return (
    <div className="py-5 sm:py-8">
      <div className="container mx-auto px-4">

        {/* Marketplace Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white flex items-start sm:items-center gap-2.5">
              <ShoppingBag className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-400 shrink-0 mt-1 sm:mt-0" />
              <span>Products, Groceries &amp; <span className="text-gradient">Goods Marketplace</span></span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              General users get <strong className="text-cyan-300">1 item / 30-day listing</strong>. Verified Businesses (₹500/mo) list <strong className="text-amber-300">unlimited items &amp; groceries</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto self-start md:self-auto">
            <button
              onClick={() => onViewAll && onViewAll(selectedCategory)}
              className="btn btn-secondary text-xs font-bold px-3.5 py-2.5 flex items-center gap-1.5 border-indigo-500/30 hover:border-indigo-500/60 text-indigo-300 hover:text-white transition-all shadow-md cursor-pointer"
              title="Open full category-wise product page"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={openPostGoodsModal}
              className="btn btn-warm text-xs font-bold px-4 py-2.5 shadow-lg shadow-rose-500/20"
            >
              <PlusCircle className="w-4 h-4" />
              <span>List Product for Sale</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="glass-card p-3 sm:p-4 mb-6 sm:mb-8 bg-slate-900/60 border border-white/10 rounded-2xl">

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-3 sm:mb-4 scrollbar-none border-b border-white/10 -mx-3 px-3 sm:mx-0 sm:px-0">
            {GOODS_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${selectedCategory === cat.id
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/30'
                  : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Sub-Filters: Condition, Price Slider & Sort */}
          <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-end">

            {/* Condition Filter */}
            <div>
              <label className="label text-xs">Condition / Type</label>
              <select
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                className="input-field text-xs py-2 bg-slate-900 text-white border-white/20 font-bold"
              >
                <option value="all" className="bg-slate-900 text-white py-1">All Conditions &amp; Fresh Goods</option>
                <option value="Brand New / Fresh" className="bg-slate-900 text-white py-1">Brand New / Fresh Pantry</option>
                <option value="Like New" className="bg-slate-900 text-white py-1">Like New</option>
                <option value="Excellent" className="bg-slate-900 text-white py-1">Excellent</option>
                <option value="Good" className="bg-slate-900 text-white py-1">Good</option>
                <option value="Fair" className="bg-slate-900 text-white py-1">Fair</option>
              </select>
            </div>

            {/* Max Price Slider */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="label text-xs mb-0">Max Price</label>
                <span className="text-xs font-bold text-indigo-400">₹{maxPrice.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min="50"
                max="1000000"
                step="1000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-indigo-500 bg-white/10 rounded-lg cursor-pointer h-1.5"
              />
            </div>

            {/* Sort Order */}
            <div>
              <label className="label text-xs">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-field text-xs py-2 bg-slate-900 text-white border-white/20 font-bold"
              >
                <option value="newest" className="bg-slate-900 text-white py-1">Newest Listings</option>
                <option value="price-low" className="bg-slate-900 text-white py-1">Price: Low to High</option>
                <option value="price-high" className="bg-slate-900 text-white py-1">Price: High to Low</option>
              </select>
            </div>

            {/* Reset Button */}
            <div className="flex items-end h-full min-[520px]:col-span-2 lg:col-span-1">
              <button
                onClick={resetFilters}
                className="btn btn-secondary w-full py-2 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>

          </div>
        </div>

        {/* Results Counter & View All Quick Link */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <p className="text-xs text-gray-400">
            Showing <strong className="text-white">{Math.min(displayedGoods.length, 5)}</strong> of <strong className="text-white">{filteredGoods.length}</strong> products
            {filteredGoods.length > 5 && (
              <span className="text-indigo-400 font-semibold ml-1.5">(Top 5 featured on homepage)</span>
            )}
          </p>
          <button
            onClick={() => onViewAll && onViewAll(selectedCategory)}
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 hover:underline cursor-pointer"
          >
            <span>View All Category-wise</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Item Cards Grid (Max 5 Displayed) */}
        {displayedGoods.length > 0 ? (
          <div>
            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {displayedGoods.map((item) => {
              const isFav = favorites.includes(item.id);
              const discount = item.originalPrice
                ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
                : 0;

              // Calculate 30-day expiration days left
              const daysLeft = item.expiresAt
                ? Math.ceil((item.expiresAt - Date.now()) / (1000 * 60 * 60 * 24))
                : 30;

              return (
                <div
                  key={item.id}
                  className="glass-card overflow-hidden flex flex-col group relative border border-white/10 hover:border-indigo-500/50 transition-all duration-300"
                >
                  {/* Image Container */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-900 cursor-pointer" onClick={() => onSelectItem(item)}>
                    <img
                      src={item.image}
                      alt={item.title}
                      onError={(e) => handleImageError(e, DEFAULT_PRODUCT_FALLBACK)}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Condition Pill */}
                    <div className="absolute top-3 left-3 flex flex-col gap-1">
                      <span className={`badge ${getConditionBadgeClass(item.condition)} shadow-lg`}>
                        {item.condition}
                      </span>

                      {/* 30-Day Listing Validity Badge */}
                      <span className="badge bg-slate-950/80 text-cyan-300 border border-cyan-400/40 text-[10px] lowercase tracking-normal">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        {daysLeft > 0 ? `${daysLeft}d validity` : 'expired'}
                      </span>
                    </div>

                    {/* Discount Badge */}
                    {discount > 0 && (
                      <div className="absolute top-3 right-3 bg-gradient-to-r from-rose-500 to-pink-600 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full shadow-lg">
                        -{discount}% OFF
                      </div>
                    )}

                    {/* Photo Count Indicator */}
                    {item.images && item.images.length > 1 && (
                      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 z-10 pointer-events-none">
                        <span className="badge bg-black/80 backdrop-blur-sm text-cyan-300 border border-cyan-400/40 text-[10px] font-bold flex items-center gap-1 shadow-md">
                          <ImageIcon className="w-3 h-3" />
                          {item.images.length}
                        </span>
                      </div>
                    )}

                    {/* Favorite Heart Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.id);
                      }}
                      className="absolute bottom-3 right-3 p-2 rounded-full bg-slate-950/70 border border-white/20 text-white hover:bg-rose-500 transition-colors shadow-lg z-10"
                      title={isFav ? 'Remove Favorite' : 'Save Favorite'}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'text-rose-500 fill-rose-500' : 'text-white'}`} />
                    </button>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Category & Location */}
                      <div className="flex items-center justify-between gap-2 text-[11px] text-gray-400 mb-2">
                        <span className="uppercase font-bold tracking-wider text-indigo-400">
                          {GOODS_CATEGORIES.find(c => c.id === item.category)?.name || item.category}
                        </span>
                        <span className="flex items-center gap-1 min-w-0 truncate">
                          <MapPin className="w-3 h-3 text-rose-400" />
                          {item.location}
                        </span>
                      </div>

                      {/* Title */}
                      <h3
                        onClick={() => onSelectItem(item)}
                        className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2 cursor-pointer mb-2"
                      >
                        {item.title}
                      </h3>

                      {/* Seller Tag & Business Tier Badge */}
                      <div className={`p-2 rounded-xl mb-3 border ${item.sellerType === 'business'
                        ? 'bg-amber-500/10 border-amber-500/30'
                        : 'bg-white/5 border-white/5'
                        }`}>
                        <div className="flex items-center gap-2">
                          <img
                            src={item.sellerAvatar}
                            alt={item.sellerName}
                            onError={(e) => handleImageError(e, DEFAULT_AVATAR_FALLBACK)}
                            className="w-5 h-5 rounded-full object-cover"
                          />
                          <div className="flex-1 truncate">
                            <span className="text-[11px] font-semibold text-white block truncate">{item.sellerName}</span>

                            {item.sellerType === 'business' ? (
                              <span className="text-[10px] text-amber-300 font-extrabold flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-amber-400" />
                                Verified Business (₹500/mo)
                              </span>
                            ) : (
                              <span className="text-[10px] text-gray-400 block truncate">General Seller (1 Item Max)</span>
                            )}
                          </div>
                          <div className="flex items-center text-[11px] text-amber-400 font-bold">
                            <Star className="w-3 h-3 fill-amber-400 mr-0.5" />
                            {item.sellerRating}
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* Pricing & Actions */}
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-lg font-extrabold text-white">
                          ₹{item.price}
                        </div>
                        {item.originalPrice && (
                          <div className="text-[11px] text-gray-400 line-through">
                            ₹{item.originalPrice}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onSelectItem(item)}
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-colors"
                          title="Quick View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => onAddToCart(item)}
                          className="btn btn-primary text-xs px-3 py-2 font-bold shadow-md"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Buy</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* View All Category-Wise Callout Banner */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-slate-900 border border-indigo-500/25 backdrop-blur-sm shadow-xl">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Looking for all products &amp; groceries?</h4>
                <p className="text-xs text-gray-400">
                  Explore complete directory of {goods.length} items organized by category
                </p>
              </div>
            </div>
            <button
              onClick={() => onViewAll && onViewAll(selectedCategory)}
              className="btn btn-primary text-xs px-4 py-2.5 font-bold shadow-md shadow-indigo-500/25 flex items-center gap-2 shrink-0 w-full sm:w-auto justify-center cursor-pointer"
            >
              <span>View All Category-wise</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        ) : (
          /* Empty State */
          <div className="glass-card p-6 sm:p-12 text-center max-w-lg mx-auto rounded-3xl border border-white/10">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4 text-indigo-400">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Products Found</h3>
            <p className="text-xs text-gray-400 mb-6">
              No products match your search criteria. Try resetting your search filters or posting your product!
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button onClick={resetFilters} className="btn btn-secondary text-xs font-bold">
                Reset Filters
              </button>
              <button onClick={openPostGoodsModal} className="btn btn-primary text-xs font-bold">
                Post a Product
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
