import React from 'react';
import { 
  ShoppingBag, 
  Wrench, 
  Sparkles, 
  PlusCircle, 
  UserCheck 
} from 'lucide-react';

export default function Hero({
  activeTab,
  setActiveTab,
  openPostGoodsModal,
  openRegisterTradeModal
}) {
  return (
    <div className="relative overflow-hidden pt-4 sm:pt-6 pb-4 sm:pb-6 bg-gradient-to-b from-slate-950 via-slate-900 to-transparent border-b border-white/5">
      
      {/* Subtle Glowing Background Accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[160px] bg-gradient-to-r from-indigo-600/15 via-purple-600/15 to-cyan-500/15 blur-[80px] rounded-full pointer-events-none" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-2xl mx-auto">
          
          {/* Badge pill */}
          <div className="inline-flex max-w-full items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] sm:text-xs font-medium text-cyan-300 mb-2.5 shadow-inner">
            <Sparkles className="w-3 h-3 text-amber-400 animate-spin" style={{ animationDuration: '8s' }} />
            <span className="truncate">Dynamic Marketplace &amp; Skilled Craftsmen Hub</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>

          {/* Streamlined Main Headline */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight mb-2">
            Buy &amp; Sell Products,{' '}
            <span className="text-gradient">Hire Trusted Trade Experts</span>
          </h1>

          {/* Compact Subtitle */}
          <p className="text-xs sm:text-sm text-gray-300 mb-4 max-w-xl mx-auto leading-relaxed">
            Your local verified network to trade pre-owned items, list groceries, and hire rated craftsmen, welders, plumbers, &amp; mechanics.
          </p>

          {/* Compact CTA Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <button
              onClick={() => setActiveTab('goods')}
              className={`btn px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs font-bold shadow-md transition-all ${
                activeTab === 'goods'
                  ? 'btn-primary shadow-indigo-500/25 ring-1 ring-indigo-400/50'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Explore Marketplace</span>
            </button>

            <button
              onClick={() => setActiveTab('trades')}
              className={`btn px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs font-bold shadow-md transition-all ${
                activeTab === 'trades'
                  ? 'btn-accent shadow-cyan-500/25 ring-1 ring-cyan-400/50'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Find Tradesmen</span>
            </button>

            <button
              onClick={openPostGoodsModal}
              className="btn btn-warm px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold shadow-md shadow-rose-500/20"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Sell Product</span>
            </button>

            <button
              onClick={openRegisterTradeModal}
              className="btn bg-cyan-600 hover:bg-cyan-500 text-white px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold shadow-md shadow-cyan-500/20"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Register Trade</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
