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
  Layers,
  SlidersHorizontal
} from 'lucide-react';
import { GOODS_CATEGORIES } from '../data/initialData';
import { handleImageError, DEFAULT_PRODUCT_FALLBACK, DEFAULT_AVATAR_FALLBACK } from '../utils/imageUtils';
import { isProductExpired, getProductDaysLeft } from '../utils/productUtils';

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
  const [showFilters, setShowFilters] = useState(false);

  // Multi-filter matching logic (excludes listings older than 30 days)
  const filteredGoods = useMemo(() => {
    return goods.filter((item) => {
      // 0. Strict 30-Day Expiration Filter
      if (isProductExpired(item)) {
        return false;
      }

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
    <div className="py-3 sm:py-5">
      <div className="container mx-auto px-4">

        {/* Marketplace Header (Compact) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 sm:mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-400 shrink-0" />
              <span>Products, Groceries &amp; <span className="text-gradient">Goods Marketplace</span></span>
            </h2>
            <p className="text-[11px] sm:text-xs text-gray-400 mt-0.5">
              General users: <strong className="text-cyan-300">1 item / 30 days</strong> • Verified Businesses (₹500/mo): <strong className="text-amber-300">unlimited items</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              onClick={() => onViewAll && onViewAll(selectedCategory)}
              className="btn btn-secondary text-xs font-bold px-3 py-1.5 flex items-center gap-1 border-indigo-500/30 hover:border-indigo-500/60 text-indigo-300 hover:text-white transition-all shadow-sm cursor-pointer"
              title="Open full category-wise product page"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={openPostGoodsModal}
              className="btn btn-warm text-xs font-bold px-3.5 py-1.5 shadow-md shadow-rose-500/20 flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>List Product</span>
            </button>
          </div>
        </div>

        {/* Slim Filter Controls Bar */}
        <div className="glass-card p-2 sm:p-2.5 mb-3 sm:mb-4 bg-slate-900/60 border border-white/10 rounded-xl">
          <div className="flex items-center justify-between gap-2">
            {/* Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1 py-0.5">
              {GOODS_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-sm shadow-indigo-500/30'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Toggle Filters Button */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shrink-0 transition-all cursor-pointer ${
                showFilters || selectedCondition !== 'all' || maxPrice < 1000000 || sortBy !== 'newest'
                  ? 'bg-indigo-500/25 text-indigo-300 border border-indigo-500/40'
                  : 'bg-white/5 text-gray-400 hover:text-white border border-white/5'
              }`}
              title="Filter by condition, price, or sort order"
            >
              <SlidersHorizontal className="w-3 h-3 text-indigo-400" />
              <span className="hidden sm:inline">Filters</span>
            </button>
          </div>

          {/* Expandable Sub-Filters (Condition, Price Slider & Sort) */}
          {showFilters && (
            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2.5 mt-2 border-t border-white/10 items-end animate-fade-in">
              <div>
                <label className="label text-[10px] mb-0.5">Condition</label>
                <select
                  value={selectedCondition}
                  onChange={(e) => setSelectedCondition(e.target.value)}
                  className="input-field text-xs py-1.5 bg-slate-900 text-white border-white/20 font-bold"
                >
                  <option value="all">All Conditions &amp; Fresh Goods</option>
                  <option value="Brand New / Fresh">Brand New / Fresh Pantry</option>
                  <option value="Like New">Like New</option>
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-0.5">
                  <label className="label text-[10px] mb-0">Max Price</label>
                  <span className="text-[11px] font-bold text-indigo-400">₹{maxPrice.toLocaleString('en-IN')}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="1000000"
                  step="1000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-indigo-500 bg-white/10 rounded-lg cursor-pointer h-1"
                />
              </div>

              <div>
                <label className="label text-[10px] mb-0.5">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input-field text-xs py-1.5 bg-slate-900 text-white border-white/20 font-bold"
                >
                  <option value="newest">Newest Listings</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>

              <div>
                <button
                  onClick={resetFilters}
                  className="btn btn-secondary w-full py-1.5 text-xs font-bold flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Results Counter & View All Quick Link */}
        <div className="flex items-center justify-between mb-2.5 flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-2">
            <p className="text-[11px] sm:text-xs text-gray-400">
              Showing <strong className="text-white">{Math.min(displayedGoods.length, 5)}</strong> of <strong className="text-white">{filteredGoods.length}</strong> items
              {filteredGoods.length > 5 && (
                <span className="text-indigo-400/90 font-medium ml-1">(top 5 featured)</span>
              )}
            </p>
            {displayedGoods.length > 2 && (
              <span className="lg:hidden text-[9px] text-cyan-300 font-semibold bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <span>Swipe</span>
                <ArrowRight className="w-2.5 h-2.5" />
              </span>
            )}
          </div>
          <button
            onClick={() => onViewAll && onViewAll(selectedCategory)}
            className="text-[11px] sm:text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 hover:underline cursor-pointer"
          >
            <span>View All Category-wise</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {/* Item Cards: 5 Products in Single Horizontal Swipeable Row on Mobile, 5-Column Grid on Desktop */}
        {displayedGoods.length > 0 ? (
          <div>
            <div className="flex lg:grid lg:grid-cols-5 gap-2.5 sm:gap-3.5 overflow-x-auto lg:overflow-x-visible pb-3 pt-1 snap-x snap-mandatory scroll-smooth no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0">
              {displayedGoods.map((item) => {
                const isFav = favorites.includes(item.id);
                const discount = item.originalPrice
                  ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
                  : 0;

                const daysLeft = getProductDaysLeft(item);

                return (
                  <div
                    key={item.id}
                    className="w-[165px] sm:w-[190px] lg:w-auto shrink-0 snap-start glass-card overflow-hidden flex flex-col group relative border border-white/10 hover:border-indigo-500/50 transition-all duration-300 rounded-xl hover:shadow-lg hover:shadow-indigo-500/10"
                  >
                    {/* Compact Image Container */}
                    <div
                      className="relative aspect-[16/11] overflow-hidden bg-slate-950 cursor-pointer"
                      onClick={() => onSelectItem(item)}
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        onError={(e) => handleImageError(e, DEFAULT_PRODUCT_FALLBACK)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />

                      {/* Top Badges */}
                      <div className="absolute top-2 left-2 flex flex-col gap-0.5 z-10">
                        <span className={`badge ${getConditionBadgeClass(item.condition)} text-[9px] px-1.5 py-0.5 shadow-md`}>
                          {item.condition}
                        </span>

                        <span className="badge bg-slate-950/80 text-cyan-300 border border-cyan-400/40 text-[8px] px-1 py-0.2 lowercase tracking-normal">
                          <Clock className="w-2.5 h-2.5 text-cyan-400" />
                          {daysLeft > 0 ? `${daysLeft}d` : 'exp'}
                        </span>
                      </div>

                      {/* Discount Badge */}
                      {discount > 0 && (
                        <div className="absolute top-2 right-2 bg-gradient-to-r from-rose-500 to-pink-600 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-full shadow-md z-10">
                          -{discount}%
                        </div>
                      )}

                      {/* Photo Count */}
                      {item.images && item.images.length > 1 && (
                        <div className="absolute bottom-2 left-2 flex items-center z-10 pointer-events-none">
                          <span className="badge bg-black/80 backdrop-blur-sm text-cyan-300 border border-cyan-400/40 text-[8px] font-bold flex items-center gap-0.5 px-1 py-0.2 shadow-sm">
                            <ImageIcon className="w-2.5 h-2.5" />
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
                        className="absolute bottom-2 right-2 p-1.5 rounded-full bg-slate-950/70 border border-white/20 text-white hover:bg-rose-500 transition-colors shadow-md z-10 cursor-pointer"
                        title={isFav ? 'Remove Favorite' : 'Save Favorite'}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'text-rose-500 fill-rose-500' : 'text-white'}`} />
                      </button>
                    </div>

                    {/* Compact Body Content */}
                    <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Category & Location */}
                        <div className="flex items-center justify-between gap-1 text-[10px] text-gray-400 mb-1">
                          <span className="uppercase font-bold tracking-wider text-indigo-400 truncate text-[9px]">
                            {GOODS_CATEGORIES.find(c => c.id === item.category)?.name || item.category}
                          </span>
                          <span className="flex items-center gap-0.5 min-w-0 truncate text-[10px]">
                            <MapPin className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                            <span className="truncate">{item.location}</span>
                          </span>
                        </div>

                        {/* Title (Single line clamp to save height) */}
                        <h3
                          onClick={() => onSelectItem(item)}
                          className="text-xs sm:text-[13px] font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-1 cursor-pointer mb-1.5 leading-snug"
                          title={item.title}
                        >
                          {item.title}
                        </h3>

                        {/* Sleek Inline Seller Tag */}
                        <div className="flex items-center justify-between text-[10px] text-gray-400 mb-2 pt-1 border-t border-white/5">
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            <img
                              src={item.sellerAvatar}
                              alt={item.sellerName}
                              onError={(e) => handleImageError(e, DEFAULT_AVATAR_FALLBACK)}
                              className="w-4 h-4 rounded-full object-cover shrink-0"
                            />
                            <span className="truncate text-gray-300 font-medium text-[10px]">{item.sellerName}</span>
                            {item.sellerType === 'business' && (
                              <span className="text-[8px] text-amber-300 font-extrabold bg-amber-500/15 border border-amber-500/30 px-1 rounded shrink-0">
                                Biz
                              </span>
                            )}
                          </div>
                          <div className="flex items-center text-[10px] text-amber-400 font-bold shrink-0 ml-1">
                            <Star className="w-2.5 h-2.5 fill-amber-400 mr-0.5" />
                            {item.sellerRating}
                          </div>
                        </div>
                      </div>

                      {/* Pricing & Actions */}
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-1.5">
                        <div className="min-w-0">
                          <div className="text-sm sm:text-base font-extrabold text-white leading-tight">
                            ₹{item.price}
                          </div>
                          {item.originalPrice && (
                            <div className="text-[10px] text-gray-400 line-through leading-tight">
                              ₹{item.originalPrice}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => onSelectItem(item)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-colors cursor-pointer"
                            title="Quick View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onAddToCart(item)}
                            className="btn btn-primary text-[11px] px-2.5 py-1.5 font-bold shadow-sm cursor-pointer flex items-center gap-1"
                          >
                            <ShoppingCart className="w-3 h-3" />
                            <span>Buy</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact View All Callout Banner */}
            <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 p-3 sm:p-3.5 rounded-xl bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-slate-900 border border-indigo-500/20 backdrop-blur-sm shadow-md">
              <div className="flex items-center gap-2.5 text-center sm:text-left">
                <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">Looking for all products &amp; groceries?</h4>
                  <p className="text-[10px] sm:text-xs text-gray-400">
                    Explore complete directory of {goods.length} items organized by category
                  </p>
                </div>
              </div>
              <button
                onClick={() => onViewAll && onViewAll(selectedCategory)}
                className="btn btn-primary text-xs px-3.5 py-1.5 font-bold shadow-sm flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-center cursor-pointer"
              >
                <span>View All Category-wise</span>
                <ArrowRight className="w-3.5 h-3.5" />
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
