import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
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
  ArrowLeft,
  ArrowRight,
  Grid,
  Search,
  Sparkles,
  Laptop,
  Wrench,
  Apple,
  Armchair,
  Bike,
  Home,
  Package,
  Layers,
  SlidersHorizontal,
  ChevronRight,
  Shirt
} from 'lucide-react';
import { GOODS_CATEGORIES } from '../data/initialData';
import { handleImageError, DEFAULT_PRODUCT_FALLBACK, DEFAULT_AVATAR_FALLBACK } from '../utils/imageUtils';
import { isProductExpired, getProductDaysLeft } from '../utils/productUtils';

// Helper to render category icon
function CategoryIcon({ iconName, className = "w-4 h-4" }) {
  switch (iconName) {
    case 'Apple':
      return <Apple className={className} />;
    case 'Shirt':
      return <Shirt className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    case 'Laptop':
      return <Laptop className={className} />;
    case 'Armchair':
      return <Armchair className={className} />;
    case 'Bike':
      return <Bike className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Grid':
      return <Grid className={className} />;
    default:
      return <Package className={className} />;
  }
}

export default function CategoryProductsPage({
  goods = [],
  onSelectItem,
  onAddToCart,
  favorites = [],
  onToggleFavorite,
  openPostGoodsModal,
  onBack,
  initialCategory = 'all'
}) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState(1000000);
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  // Sync if initialCategory prop changes
  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  // Compute active goods (within 30 days)
  const activeGoods = useMemo(() => {
    return goods.filter((item) => !isProductExpired(item));
  }, [goods]);

  // Compute category item counts based on active goods
  const categoryCounts = useMemo(() => {
    const counts = { all: activeGoods.length };
    activeGoods.forEach((item) => {
      const cat = item.category || 'other';
      // Normalize groceries synonyms
      const normalizedCat = (cat === 'food_groceries' || cat === 'Food&Groceries' || cat === 'food-groceries')
        ? 'groceries'
        : cat;
      counts[normalizedCat] = (counts[normalizedCat] || 0) + 1;
    });
    return counts;
  }, [activeGoods]);

  // Filter goods based on search, condition, price, and sort
  const filteredGoods = useMemo(() => {
    return activeGoods.filter((item) => {
      // 1. Search Query
      if (searchQuery && searchQuery.trim() !== '') {
        const q = searchQuery.trim().toLowerCase();
        const matchesTitle = item.title?.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        const matchesSeller = item.sellerName?.toLowerCase().includes(q);
        const matchesCat = item.category?.toLowerCase().includes(q);
        const matchesLoc = item.location?.toLowerCase().includes(q);
        const matchesCond = item.condition?.toLowerCase().includes(q);
        const matchesSpecs = Array.isArray(item.specifications)
          ? item.specifications.some(s => typeof s === 'string' && s.toLowerCase().includes(q))
          : false;

        if (!matchesTitle && !matchesDesc && !matchesSeller && !matchesCat && !matchesLoc && !matchesCond && !matchesSpecs) {
          return false;
        }
      }

      // 2. Condition match
      if (selectedCondition !== 'all' && item.condition !== selectedCondition) {
        return false;
      }

      // 3. Price match
      if (item.price > maxPrice) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      return 0;
    });
  }, [goods, searchQuery, selectedCondition, maxPrice, sortBy]);

  // Build list of category sections
  // When selectedCategory === 'all', group all filtered goods by each category
  // When selectedCategory !== 'all', display only that category
  const categoriesToDisplay = useMemo(() => {
    const nonAllCategories = GOODS_CATEGORIES.filter(c => c.id !== 'all');

    if (selectedCategory !== 'all') {
      const singleCat = nonAllCategories.find(c => c.id === selectedCategory) || {
        id: selectedCategory,
        name: selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1),
        icon: 'Package'
      };
      const items = filteredGoods.filter((item) => {
        if (selectedCategory === 'groceries') {
          return item.category === 'groceries' || item.category === 'food_groceries' || item.category === 'Food&Groceries' || item.category === 'food-groceries';
        }
        return item.category === selectedCategory;
      });
      return [{ ...singleCat, items }];
    }

    // 'all' category: group all categories that have at least 1 item matching current filters
    const grouped = nonAllCategories.map((cat) => {
      const items = filteredGoods.filter((item) => {
        if (cat.id === 'groceries') {
          return item.category === 'groceries' || item.category === 'food_groceries' || item.category === 'Food&Groceries' || item.category === 'food-groceries';
        }
        return item.category === cat.id;
      });
      return { ...cat, items };
    });

    // Also collect any items that belong to custom/uncategorized categories
    const knownCatIds = new Set(nonAllCategories.map(c => c.id));
    const otherItems = filteredGoods.filter(item => {
      const isGroceries = item.category === 'groceries' || item.category === 'food_groceries' || item.category === 'Food&Groceries' || item.category === 'food-groceries';
      return !isGroceries && !knownCatIds.has(item.category);
    });

    if (otherItems.length > 0) {
      grouped.push({
        id: 'other',
        name: 'More Goods & Products',
        icon: 'Package',
        items: otherItems
      });
    }

    return grouped;
  }, [filteredGoods, selectedCategory]);

  const totalDisplayedItems = useMemo(() => {
    return categoriesToDisplay.reduce((sum, cat) => sum + cat.items.length, 0);
  }, [categoriesToDisplay]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedCondition('all');
    setSearchQuery('');
    setMaxPrice(1000000);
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
    <div className="min-h-screen pb-20 pt-4 sm:pt-6 bg-slate-950 text-white">
      <div className="container mx-auto px-4 max-w-7xl">

        {/* Top Back Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-white/10">
          <button
            onClick={onBack}
            className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-indigo-600/20 text-gray-300 hover:text-white border border-white/10 hover:border-indigo-500/40 transition-all font-semibold text-xs sm:text-sm cursor-pointer shadow-md"
            aria-label="Back to main marketplace"
          >
            <ArrowLeft className="w-4 h-4 text-indigo-400 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Marketplace</span>
          </button>

          {/* Breadcrumb Info */}
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>Market</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
            <span className="text-indigo-400 font-bold">Category-wise Product List</span>
          </div>
        </div>

        {/* Header Hero Section */}
        <div className="glass-card p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 mb-8 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-xs font-bold mb-3">
                <Layers className="w-3.5 h-3.5" />
                <span>Full Categorized Product Catalog</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
                Products, Groceries &amp; <span className="text-gradient">Goods by Category</span>
              </h1>
              <p className="text-xs sm:text-sm text-gray-300 mt-2 leading-relaxed">
                Explore all verified items, groceries, and tools organized into distinct departments.
                Filter by specific category or browse each section below.
              </p>

              {/* Quick stats pills */}
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="badge bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-xs px-2.5 py-1">
                  <strong>{activeGoods.length}</strong> Active Items
                </span>
                <span className="badge bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-xs px-2.5 py-1">
                  <strong>{GOODS_CATEGORIES.length - 1}</strong> Departments
                </span>
                <span className="badge bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs px-2.5 py-1">
                  Verified Local Sellers
                </span>
              </div>
            </div>

            {/* Post Product CTA */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
              <button
                onClick={openPostGoodsModal}
                className="btn btn-warm text-xs sm:text-sm font-bold px-5 py-3 shadow-lg shadow-rose-500/25 flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                <span>List Product for Sale</span>
              </button>

              <button
                onClick={() => setShowFilters(prev => !prev)}
                className="btn btn-secondary text-xs sm:text-sm font-bold px-4 py-2.5 flex items-center justify-center gap-2"
              >
                <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
                <span>{showFilters ? 'Hide Advanced Filters' : 'Refine & Sort'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all products by name, brand, seller, or keywords..."
            className="w-full pl-12 pr-10 py-3.5 bg-slate-900/90 text-white placeholder-gray-400 text-sm rounded-2xl border border-white/15 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition-all outline-none shadow-lg"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs font-bold p-1"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Selector Tabs / Quick Jump Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <Grid className="w-3.5 h-3.5 text-indigo-400" />
              <span>Jump to Department:</span>
            </h2>
            {selectedCategory !== 'all' && (
              <button
                onClick={() => setSelectedCategory('all')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-bold underline"
              >
                View All Categories Grouped
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
            {GOODS_CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.id] || 0;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30 scale-105'
                      : 'bg-slate-900/80 text-gray-300 hover:bg-slate-800 border border-white/10 hover:border-white/20'
                  }`}
                >
                  <CategoryIcon iconName={cat.icon} className="w-3.5 h-3.5" />
                  <span>{cat.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    isSelected ? 'bg-black/30 text-white' : 'bg-white/10 text-gray-400'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Advanced Filters Bar */}
        {showFilters && (
          <div className="glass-card p-4 sm:p-5 mb-8 bg-slate-900/90 border border-indigo-500/30 rounded-2xl animate-fade-in shadow-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">

              {/* Condition */}
              <div>
                <label className="label text-xs">Condition / Type</label>
                <select
                  value={selectedCondition}
                  onChange={(e) => setSelectedCondition(e.target.value)}
                  className="input-field text-xs py-2 bg-slate-900 text-white border-white/20 font-bold"
                >
                  <option value="all">All Conditions &amp; Fresh Goods</option>
                  <option value="Brand New / Fresh">Brand New / Fresh Pantry</option>
                  <option value="Like New">Like New</option>
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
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
                  <option value="newest">Newest Listings</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>

              {/* Reset Filters */}
              <div>
                <button
                  onClick={resetFilters}
                  className="btn btn-secondary w-full py-2 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All Filters</span>
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Category-Wise Product Sections */}
        {totalDisplayedItems > 0 ? (
          <div className="space-y-12">
            {categoriesToDisplay.map((catGroup) => {
              // If group has no items, skip when in 'all' view or show friendly empty state
              if (catGroup.items.length === 0) {
                if (selectedCategory === 'all') return null;
                return (
                  <div key={catGroup.id} className="glass-card p-8 text-center rounded-3xl border border-white/10 bg-slate-900/50">
                    <div className="w-12 h-12 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto mb-3">
                      <CategoryIcon iconName={catGroup.icon} className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1">No items currently in {catGroup.name}</h3>
                    <p className="text-xs text-gray-400 mb-4">Be the first to list a product under this category!</p>
                    <button onClick={openPostGoodsModal} className="btn btn-primary text-xs font-bold">
                      Post in {catGroup.name}
                    </button>
                  </div>
                );
              }

              return (
                <section
                  key={catGroup.id}
                  id={`cat-section-${catGroup.id}`}
                  className="pt-2"
                >
                  {/* Category Section Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30 shadow-md">
                        <CategoryIcon iconName={catGroup.icon} className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                          <span>{catGroup.name}</span>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/30">
                            {catGroup.items.length} {catGroup.items.length === 1 ? 'item' : 'items'}
                          </span>
                        </h2>
                        <p className="text-xs text-gray-400">
                          {catGroup.id === 'groceries'
                            ? 'Fresh produce, spices, packaged staples and local pantry'
                            : catGroup.id === 'fashion'
                            ? 'Clothing, footwear, beauty, cosmetics, jewelry & accessories'
                            : `All verified listings in ${catGroup.name}`}
                        </p>
                      </div>
                    </div>

                    {selectedCategory === 'all' && (
                      <button
                        onClick={() => setSelectedCategory(catGroup.id)}
                        className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 self-start sm:self-auto hover:underline"
                      >
                        <span>Focus on {catGroup.name} only</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Cards Grid */}
                  <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                    {catGroup.items.map((item) => {
                      const isFav = favorites.includes(item.id);
                      const discount = item.originalPrice
                        ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
                        : 0;

                      const daysLeft = getProductDaysLeft(item);

                      return (
                        <div
                          key={item.id}
                          className="glass-card overflow-hidden flex flex-col group relative border border-white/10 hover:border-indigo-500/50 transition-all duration-300 bg-slate-900/70 rounded-2xl hover:shadow-xl hover:shadow-indigo-500/10"
                        >
                          {/* Image Container */}
                          <div
                            className="relative aspect-[4/3] overflow-hidden bg-slate-950 cursor-pointer"
                            onClick={() => onSelectItem(item)}
                          >
                            <img
                              src={item.image}
                              alt={item.title}
                              onError={(e) => handleImageError(e, DEFAULT_PRODUCT_FALLBACK)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />

                            {/* Condition Pill */}
                            <div className="absolute top-3 left-3 flex flex-col gap-1 z-10">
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
                              <div className="absolute top-3 right-3 bg-gradient-to-r from-rose-500 to-pink-600 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full shadow-lg z-10">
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
                              className="absolute bottom-3 right-3 p-2 rounded-full bg-slate-950/70 border border-white/20 text-white hover:bg-rose-500 transition-colors shadow-lg z-10 cursor-pointer"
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
                                  <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                                  <span className="truncate">{item.location}</span>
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
                              <div className={`p-2 rounded-xl mb-3 border ${
                                item.sellerType === 'business'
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
                                        Verified Business
                                      </span>
                                    ) : (
                                      <span className="text-[10px] text-gray-400 block truncate">General Seller</span>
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
                                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 transition-colors cursor-pointer"
                                  title="Quick View Details"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => onAddToCart(item)}
                                  className="btn btn-primary text-xs px-3 py-2 font-bold shadow-md cursor-pointer"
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
                </section>
              );
            })}
          </div>
        ) : (
          /* Empty Search / Filter State */
          <div className="glass-card p-8 sm:p-14 text-center max-w-lg mx-auto rounded-3xl border border-white/10 bg-slate-900/60 shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4 text-indigo-400">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Matching Products Found</h3>
            <p className="text-xs text-gray-400 mb-6">
              We couldn't find any products matching your current filters or search query.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button onClick={resetFilters} className="btn btn-secondary text-xs font-bold">
                Reset All Filters
              </button>
              <button onClick={openPostGoodsModal} className="btn btn-primary text-xs font-bold">
                Post a Product
              </button>
            </div>
          </div>
        )}

        {/* Bottom Back Button Banner */}
        <div className="mt-16 text-center">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white/5 hover:bg-indigo-600/20 text-gray-300 hover:text-white border border-white/15 hover:border-indigo-500/40 transition-all font-bold text-sm shadow-xl cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-indigo-400" />
            <span>Return to Main Marketplace</span>
          </button>
        </div>

      </div>
    </div>
  );
}
