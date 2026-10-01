import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle, 
  Send, 
  Sparkles
} from 'lucide-react';

export default function SponsorPage({ sponsor, onBack }) {
  const [formData, setFormData] = useState({
    fullName: '',
    whatsapp: '',
    email: '',
    propertyType: '',
    locality: '',
    budget: '',
  });

  const [sponsorName, setSponsorName] = useState('');
  const [offerText, setOfferText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null); // 'success' | 'error' | null
  const [statusMessage, setStatusMessage] = useState('');

  // Extract query params or fallback to props on load
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const sponsorParam = qs.get('sponsor') || sponsor?.sponsorName || sponsor?.title || '';
    const offerParam = qs.get('offer') || sponsor?.discountCode || sponsor?.promoCode || sponsor?.subtitle || '';
    const localityParam = qs.get('locality') || '';

    setSponsorName(sponsorParam);
    setOfferText(offerParam);

    if (localityParam) {
      setFormData(prev => ({ ...prev, locality: localityParam }));
    }
  }, [sponsor]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    const payload = {
      ...formData,
      sponsor_name: sponsorName,
      promo_code: offerText,
      utm_source: new URLSearchParams(window.location.search).get('utm_source') || 'vekyd_app',
      pageUrl: window.location.href,
      timestamp: new Date().toISOString(),
    };

    const WEBHOOK_ENDPOINT = "https://YOUR-WEBHOOK-ENDPOINT-HERE";

    try {
      if (WEBHOOK_ENDPOINT.includes("YOUR-WEBHOOK-ENDPOINT-HERE")) {
        // Mock success when placeholder webhook is present
        await new Promise(resolve => setTimeout(resolve, 800));
        setSubmitStatus('success');
        setStatusMessage('Thank you! Your inquiry has been registered. Our property coordinator will reach out on WhatsApp shortly.');
        setFormData({
          fullName: '',
          whatsapp: '',
          email: '',
          propertyType: '',
          locality: '',
          budget: '',
        });
      } else {
        const response = await fetch(WEBHOOK_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error(`Server responded with status ${response.status}`);

        setSubmitStatus('success');
        setStatusMessage('Thank you! Your inquiry has been registered. Our property coordinator will reach out on WhatsApp shortly.');
        setFormData({
          fullName: '',
          whatsapp: '',
          email: '',
          propertyType: '',
          locality: '',
          budget: '',
        });
      }
    } catch (err) {
      console.error('Submission error:', err);
      setSubmitStatus('error');
      setStatusMessage('Oops! Something went wrong while submitting. Please try again or reach out on WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6">
      <div className="max-w-xl mx-auto">
        {/* Navigation / Back Button */}
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white mb-6 transition-colors group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            Back to Marketplace
          </button>
        )}

        {/* Card Container */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
          
          {/* Hero Header */}
          <div className="relative p-6 sm:p-8 text-white overflow-hidden bg-gradient-to-br from-indigo-700 via-blue-600 to-sky-600">
            {/* Background Sponsor Image with Overlay */}
            {sponsor?.image && (
              <div className="absolute inset-0 z-0">
                <img
                  src={sponsor.image}
                  alt={sponsor.title || sponsorName}
                  className="w-full h-full object-cover opacity-20"
                />
                <div className="absolute inset-0 bg-gradient-to-br from-slate-950/80 via-slate-900/70 to-indigo-950/80" />
              </div>
            )}

            <div className="relative z-10">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-sky-100 text-xs font-semibold border border-white/20">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  {sponsor?.sponsorTier || 'Verified Sponsor'}
                </span>
                {sponsorName && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[11px] font-bold">
                    {sponsorName}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                {sponsor?.title || (sponsorName ? `Exclusive Inquiry for ${sponsorName}` : 'Exclusive Nashik Property Inquiry')}
              </h1>
              
              <p className="text-sky-100 text-xs sm:text-sm font-medium opacity-90 max-w-xl">
                {sponsor?.subtitle || 'Direct developer pricing, priority site visits & exclusive booking incentives.'}
              </p>

              {offerText && (
                <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow-md">
                  <span>Active Offer Code: <strong>{offerText}</strong></span>
                </div>
              )}
            </div>

            {/* Subtle decorative background circle */}
            <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          </div>

          {/* Body Content / Form */}
          <div className="p-6 sm:p-8">
            {submitStatus === 'success' ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Inquiry Received!</h3>
                <p className="text-sm text-slate-300 max-w-md mx-auto mb-6">
                  {statusMessage}
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSubmitStatus(null)}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold transition cursor-pointer"
                  >
                    Submit Another Inquiry
                  </button>
                  {onBack && (
                    <button
                      type="button"
                      onClick={onBack}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer shadow-lg shadow-blue-600/30"
                    >
                      Return to Marketplace
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {submitStatus === 'error' && (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <span>{statusMessage}</span>
                  </div>
                )}

                {/* Full Name */}
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    required
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                  />
                </div>

                {/* WhatsApp Mobile Number */}
                <div>
                  <label htmlFor="whatsapp" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    WhatsApp Mobile Number <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      id="whatsapp"
                      name="whatsapp"
                      pattern="[6-9]\d{9}"
                      required
                      value={formData.whatsapp}
                      onChange={handleChange}
                      placeholder="10-digit Indian mobile number"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                    />
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    e.g. 9876543210 (direct updates & brochure sent here)
                  </span>
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Email Address <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                  />
                </div>

                {/* Property Type & Locality Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Requirement / Property Type */}
                  <div>
                    <label htmlFor="propertyType" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Property Type <span className="text-rose-400">*</span>
                    </label>
                    <select
                      id="propertyType"
                      name="propertyType"
                      required
                      value={formData.propertyType}
                      onChange={handleChange}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                    >
                      <option value="">Select Requirement...</option>
                      <option value="1 BHK">1 BHK</option>
                      <option value="2 BHK">2 BHK</option>
                      <option value="3 BHK">3 BHK</option>
                      <option value="Row House / Villa">Row House / Villa</option>
                      <option value="NA Residential Plot">NA Residential Plot</option>
                      <option value="Commercial Space">Commercial Space</option>
                    </select>
                  </div>

                  {/* Locality */}
                  <div>
                    <label htmlFor="locality" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Nashik Locality <span className="text-rose-400">*</span>
                    </label>
                    <select
                      id="locality"
                      name="locality"
                      required
                      value={formData.locality}
                      onChange={handleChange}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                    >
                      <option value="">Select Locality...</option>
                      <option value="Gangapur Road">Gangapur Road</option>
                      <option value="Indira Nagar">Indira Nagar</option>
                      <option value="Govind Nagar">Govind Nagar</option>
                      <option value="Nashik Road">Nashik Road</option>
                      <option value="Pathardi Phata">Pathardi Phata</option>
                      <option value="Panchavati">Panchavati</option>
                      <option value="Other / Flexible">Other / Flexible</option>
                    </select>
                  </div>
                </div>

                {/* Budget Range */}
                <div>
                  <label htmlFor="budget" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Budget Range <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="budget"
                    name="budget"
                    required
                    value={formData.budget}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                  >
                    <option value="">Select Budget Range...</option>
                    <option value="Under ₹30 Lakhs">Under ₹30 Lakhs</option>
                    <option value="₹30L - ₹50L">₹30L - ₹50L</option>
                    <option value="₹50L - ₹75L">₹50L - ₹75L</option>
                    <option value="₹75L - ₹1 Cr">₹75L - ₹1 Cr</option>
                    <option value="Above ₹1 Cr">Above ₹1 Cr</option>
                  </select>
                </div>

                {/* Submit Button */}
                <div className="pt-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Submitting Inquiry...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Submit Property Inquiry
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Footer note */}
          <div className="bg-slate-950/60 px-6 py-4 border-t border-slate-800 text-center">
            <p className="text-xs text-slate-500">
              © {new Date().getFullYear()} vekyd.one@gmail.com • Nashik, Maharashtra
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
