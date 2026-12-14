import React, { useState, useEffect } from 'react';
import { X, UserCheck, Wrench, Sparkles, ShieldCheck, Hammer, AlertCircle } from 'lucide-react';
import { TRADE_CATEGORIES } from '../../data/initialData';
import ImageUploader from '../Common/ImageUploader';
import { DEFAULT_AVATAR_FALLBACK } from '../../utils/imageUtils';

export default function RegisterTradeModal({
  isOpen,
  onClose,
  onRegisterTrade,
  tradeCategories,
  currentUser,
  openAuthModal
}) {
  const [name, setName] = useState(currentUser?.name || '');
  const [tradeCategory, setTradeCategory] = useState('welder');
  const [customTradeCategory, setCustomTradeCategory] = useState('');
  const [title, setTitle] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatar || '');

  useEffect(() => {
    if (currentUser) {
      if (!name) setName(currentUser.name || '');
      if (!email) setEmail(currentUser.email || '');
      if (!phone && currentUser.phone) {
        setPhone(`${currentUser.countryCode || ''} ${currentUser.phone}`.trim());
      }
      if (!location) {
        const userLoc = currentUser.location || [currentUser.cityState, currentUser.country].filter(Boolean).join(', ');
        if (userLoc) setLocation(userLoc);
      }
      if (!avatarUrl && currentUser.avatar) setAvatarUrl(currentUser.avatar);
    }
  }, [currentUser]);

  if (!isOpen) return null;

  const categoriesList = tradeCategories && tradeCategories.length > 0 ? tradeCategories : TRADE_CATEGORIES;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentUser) {
      if (openAuthModal) openAuthModal();
      return;
    }
    if (!name || !title || !hourlyRate) return;

    const finalTradeCategory = tradeCategory === 'other' 
      ? (customTradeCategory.trim() || 'Custom Trade Specialist') 
      : tradeCategory;

    const newTradesman = {
      id: `t-custom-${Date.now()}`,
      userId: currentUser.id,
      name: name.trim() || currentUser.name || 'Registered Pro',
      tradeCategory: finalTradeCategory,
      title,
      experienceYears: Number(experienceYears) || 5,
      hourlyRate: Number(hourlyRate),
      location: location || 'Local Service Region',
      rating: 5.0,
      reviewCount: 1,
      verificationStatus: 'Verified Pro',
      avatar: avatarUrl || currentUser.avatar || DEFAULT_AVATAR_FALLBACK,
      bio: bio || 'Professional skilled trade specialist ready for quality contracts and jobs.',
      skills: skills ? skills.split(',').map(s => s.trim()) : ['Quality Workmanship', 'Licensed Specialist'],
      portfolio: [
        'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&q=80&w=600',
        'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=600'
      ],
      phone: phone || '(555) 019-2834',
      email: email.trim() || currentUser.email || `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      availableNow: true
    };

    onRegisterTrade(newTradesman);
    onClose();
    // Reset
    setName('');
    setTitle('');
    setTradeCategory('welder');
    setCustomTradeCategory('');
    setHourlyRate('');
    setExperienceYears('');
    setBio('');
    setSkills('');
    setAvatarUrl('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="glass-card w-full max-w-2xl bg-slate-900 border border-white/15 rounded-t-3xl sm:rounded-3xl p-4 sm:p-6 relative max-h-[94dvh] sm:max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Register as a Trade Professional</h2>
            <p className="text-xs text-gray-400">Join our specialized menu of Craftsmen, Welders, Electricians, Plumbers &amp; Masons</p>
          </div>
        </div>

        {/* Require registration to offer services */}
        {!currentUser ? (
          <div className="p-5 rounded-2xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-xs space-y-3 animate-fade-in mb-4">
            <div className="flex items-center gap-2 font-bold text-sm text-cyan-300">
              <AlertCircle className="w-5 h-5 shrink-0 text-cyan-400" />
              <span>Registration Required to Offer Services</span>
            </div>
            <p className="leading-relaxed">
              Only registered members can offer services and register as certified skilled trade professionals. Please register an account or log in to create your trade profile.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-2 border-t border-cyan-500/20">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (openAuthModal) openAuthModal();
                }}
                className="btn bg-cyan-600 hover:bg-cyan-500 text-white text-xs py-2 px-4 font-bold w-full sm:w-auto justify-center"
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
        ) : (
          /* Form */
          <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g., Marcus Vance"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">Specialty Category *</label>
              <select
                value={tradeCategory}
                onChange={(e) => setTradeCategory(e.target.value)}
                className="input-field font-bold border border-white/20 focus:border-cyan-400"
                style={{ backgroundColor: '#0b0f19', color: '#ffffff', colorScheme: 'dark' }}
              >
                {categoriesList.filter(c => c.id !== 'all').map((cat) => (
                  <option key={cat.id} value={cat.name} style={{ backgroundColor: '#0b0f19', color: '#ffffff' }}>
                    {cat.name}
                  </option>
                ))}
                <option value="other" style={{ backgroundColor: '#0b0f19', color: '#fbbf24', fontWeight: 'bold' }}>
                  + Other (Register Custom Trade Category)
                </option>
              </select>
            </div>
          </div>

          {/* Custom Trade Name Input */}
          {tradeCategory === 'other' && (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 animate-fade-in">
              <label className="label text-amber-300 font-bold text-xs">Enter Your Custom Trade Category Name *</label>
              <input
                type="text"
                required
                placeholder="e.g., Solar Technician, Roofer, Locksmith, HVAC Specialist, Contractor..."
                value={customTradeCategory}
                onChange={(e) => setCustomTradeCategory(e.target.value)}
                className="input-field bg-slate-950 text-white border-amber-500/40 text-xs font-semibold"
              />
            </div>
          )}

          <div>
            <label className="label">Professional Title / Headline *</label>
            <input
              type="text"
              required
              placeholder="e.g., Certified 6G Pipe & Structural Welder"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Hourly Rate (₹/hr) *</label>
              <input
                type="number"
                required
                placeholder="85"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">Years Experience</label>
              <input
                type="number"
                placeholder="10"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">Service Location</label>
              <input
                type="text"
                placeholder="Denver, CO & Surrounding"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Phone Number</label>
              <input
                type="text"
                placeholder="(303) 555-0192"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                placeholder="marcus@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label">Skills &amp; Specializations (comma separated)</label>
            <input
              type="text"
              placeholder="e.g., TIG Welding, Panel Upgrades, Custom Joinery, Travertine Masonry"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Profile / Bio Summary</label>
            <textarea
              rows={3}
              placeholder="Describe your certifications, tools owned, guarantee, past project highlights..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="input-field"
            />
          </div>

          {/* Craftsman Profile Photo Uploader */}
          <ImageUploader
            value={avatarUrl}
            onChange={setAvatarUrl}
            label="Craftsman Profile Photo / Avatar"
            helpText="Upload profile photo from Phone/PC gallery"
            fallbackType={DEFAULT_AVATAR_FALLBACK}
          />

          {/* Submit Action */}
          <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-white/10">
            <button type="button" onClick={onClose} className="btn btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" className="btn btn-emerald text-xs px-6 py-2.5 font-bold shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="w-4 h-4" />
              <span>Create Pro Profile Now</span>
            </button>
          </div>

        </form>
        )}

      </div>
    </div>
  );
}
