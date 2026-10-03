/*  SponsorPage.jsx  */
import React, { useEffect, useState } from "react";

/* -------------------------------------------------------------
   CONFIGURATION
   ------------------------------------------------------------- */
const WEBHOOK_ENDPOINT =
  "https://script.google.com/macros/s/AKfycbxrMCWCEJ5PWeXMswWXL5oMxPHTzf4cwCWOu7v9w9IyW4_4B9DFB8DRNyuVB-9IXufA/exec";

// REPLACE THIS with your WhatsApp number (Include 91, no '+' or '-' or spaces)
const VEKYD_WHATSAPP_NUMBER = "918485883994";

/* -------------------------------------------------------------
   Helper: extract query-string parameters
   ------------------------------------------------------------- */
const useQueryParams = () => {
  const [params, setParams] = useState({});
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const obj = {};
    qs.forEach((value, key) => (obj[key] = value));
    setParams(obj);
  }, []);
  return params;
};

/* -------------------------------------------------------------
   Main component
   ------------------------------------------------------------- */
const SponsorPage = ({ sponsor, onBack }) => {
  const query = useQueryParams();

  /* ---------- UI state ---------- */
  const [headline, setHeadline] = useState("Exclusive Nashik Property Inquiry");
  const [showOffer, setShowOffer] = useState(false);
  const [offerCode, setOfferCode] = useState("");

  const initialFormData = {
    fullName: "",
    whatsapp: "",
    email: "",
    propertyType: "",
    locality: "",
    budget: "",
    sponsor_name: "",
    promo_code: "",
    utm_source: "",
    pageUrl: window.location.href,
    timestamp: new Date().toISOString(),
  };

  const [formData, setFormData] = useState(initialFormData);
  const [submitting, setSubmitting] = useState(false);
  const [response, setResponse] = useState(null);

  /* ---------- Personalisation ---------- */
  useEffect(() => {
    if (query.sponsor) {
      setHeadline(`Exclusive Inquiry for ${query.sponsor}`);
      setFormData((prev) => ({ ...prev, sponsor_name: query.sponsor }));
    }
    if (query.offer) {
      setOfferCode(query.offer);
      setShowOffer(true);
      setFormData((prev) => ({ ...prev, promo_code: query.offer }));
    }
    if (query.utm_source) {
      setFormData((prev) => ({ ...prev, utm_source: query.utm_source }));
    }
    if (query.locality) {
      setFormData((prev) => ({
        ...prev,
        locality: query.locality,
      }));
    }
  }, [query]);

  /* ---------- Form change handler ---------- */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* ---------- Reset Handler ---------- */
  const handleReset = () => {
    setFormData({
      ...initialFormData,
      sponsor_name: query.sponsor || "",
      promo_code: query.offer || "",
      utm_source: query.utm_source || "",
      locality: query.locality || "",
      pageUrl: window.location.href,
      timestamp: new Date().toISOString(),
    });
    setResponse(null);
  };

  /* ---------- Submit handler ---------- */
  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    const requiredKeys = [
      { key: "fullName", name: "Full Name" },
      { key: "whatsapp", name: "WhatsApp Number" },
      { key: "email", name: "Email Address" },
      { key: "propertyType", name: "Property Type" },
      { key: "locality", name: "Locality" },
      { key: "budget", name: "Budget" },
    ];

    for (const item of requiredKeys) {
      if (!formData[item.key] || formData[item.key].trim() === "") {
        alert(`Please select or enter your ${item.name}`);
        return;
      }
    }

    const digitsOnly = formData.whatsapp.replace(/\D/g, "");
    if (digitsOnly.length < 10) {
      alert("Please enter a valid 10-digit mobile number for WhatsApp.");
      return;
    }

    setSubmitting(true);

    try {
      await fetch(WEBHOOK_ENDPOINT, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(formData),
      });

      setResponse({
        type: "success",
        msg: "Thank you! Your inquiry has been registered. Our property coordinator will reach out on WhatsApp shortly.",
      });
    } catch (err) {
      console.error("Submission failed:", err);
      setResponse({
        type: "error",
        msg: "Could not send your inquiry. Please try again or reach out directly at vekyd.one@gmail.com.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  /* Dynamic WhatsApp Click-to-Chat Link */
  const buildWhatsAppUrl = () => {
    const text = `Hello Vekyd, I just submitted an inquiry on your website!\n\nName: ${formData.fullName}\nLooking for: ${formData.propertyType} in ${formData.locality}\nBudget: ${formData.budget}\n\nPlease share the matching verified properties.`;
    return `https://wa.me/${VEKYD_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  /* ---------- Render ---------- */
  return (
    <div style={styles.wrapper}>
      <section style={styles.hero}>
        <h1 style={{ margin: 0, fontSize: "1.45rem", fontWeight: 700 }}>{headline}</h1>
        <div style={styles.badge}>
          Verified Builders • RERA-Approved • Direct Developer Pricing
        </div>
      </section>

      {showOffer && (
        <div style={styles.offerBadge}>Active Offer: {offerCode} applied</div>
      )}

      {response ? (
        <div
          style={{
            ...styles.card,
            ...(response.type === "success"
              ? styles.successCard
              : styles.errorCard),
          }}
        >
          <div style={{ fontSize: "1.05rem", lineHeight: 1.6, marginBottom: "1.5rem" }}>
            {response.msg}
          </div>

          <div style={styles.actionButtonGroup}>
            {/* Direct Instant WhatsApp Chat Button */}
            {response.type === "success" && (
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.actionBtnWhatsApp}
              >
                💬 Chat on WhatsApp Now
              </a>
            )}

            <button
              type="button"
              onClick={handleReset}
              style={styles.actionBtnPrimary}
            >
              Submit Another Inquiry
            </button>

            <button
              type="button"
              onClick={() => {
                if (onBack) {
                  onBack();
                } else {
                  window.location.href = "/";
                }
              }}
              style={styles.actionBtnSecondary}
            >
              Back to Marketplace
            </button>
          </div>
        </div>
      ) : (
        <div style={styles.form}>
          <div style={styles.field}>
            <label htmlFor="fullName" style={styles.label}>
              Full Name *
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              style={styles.input}
              placeholder="e.g. Rahul Sharma"
              value={formData.fullName}
              onChange={handleChange}
            />
          </div>

          <div style={styles.field}>
            <label htmlFor="whatsapp" style={styles.label}>
              WhatsApp Mobile Number *
            </label>
            <input
              type="tel"
              id="whatsapp"
              name="whatsapp"
              style={styles.input}
              placeholder="10-digit Indian number"
              value={formData.whatsapp}
              onChange={handleChange}
            />
          </div>

          <div style={styles.field}>
            <label htmlFor="email" style={styles.label}>
              Email Address *
            </label>
            <input
              type="email"
              id="email"
              name="email"
              style={styles.input}
              placeholder="rahul@example.com"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div style={styles.field}>
            <label htmlFor="propertyType" style={styles.label}>
              Requirement / Property Type *
            </label>
            <select
              id="propertyType"
              name="propertyType"
              style={styles.select}
              value={formData.propertyType}
              onChange={handleChange}
            >
              <option value="" style={styles.option}>Select Property Type…</option>
              <option value="1 BHK" style={styles.option}>1 BHK</option>
              <option value="2 BHK" style={styles.option}>2 BHK</option>
              <option value="3 BHK" style={styles.option}>3 BHK</option>
              <option value="Row House / Villa" style={styles.option}>Row House / Villa</option>
              <option value="NA Residential Plot" style={styles.option}>NA Residential Plot</option>
              <option value="Commercial Space" style={styles.option}>Commercial Space</option>
            </select>
          </div>

          <div style={styles.field}>
            <label htmlFor="locality" style={styles.label}>
              Preferred Nashik Locality *
            </label>
            <select
              id="locality"
              name="locality"
              style={styles.select}
              value={formData.locality}
              onChange={handleChange}
            >
              <option value="" style={styles.option}>Select Locality…</option>
              <option value="Gangapur Road" style={styles.option}>Gangapur Road</option>
              <option value="Indira Nagar" style={styles.option}>Indira Nagar</option>
              <option value="Govind Nagar" style={styles.option}>Govind Nagar</option>
              <option value="Nashik Road" style={styles.option}>Nashik Road</option>
              <option value="Pathardi Phata" style={styles.option}>Pathardi Phata</option>
              <option value="Panchavati" style={styles.option}>Panchavati</option>
              <option value="Other / Flexible" style={styles.option}>Other / Flexible</option>
            </select>
          </div>

          <div style={styles.field}>
            <label htmlFor="budget" style={styles.label}>
              Budget Range *
            </label>
            <select
              id="budget"
              name="budget"
              style={styles.select}
              value={formData.budget}
              onChange={handleChange}
            >
              <option value="" style={styles.option}>Select Budget Range…</option>
              <option value="Under ₹30 Lakhs" style={styles.option}>Under ₹30 Lakhs</option>
              <option value="₹30L - ₹50L" style={styles.option}>₹30L - ₹50L</option>
              <option value="₹50L - ₹75L" style={styles.option}>₹50L - ₹75L</option>
              <option value="₹75L - ₹1 Cr" style={styles.option}>₹75L - ₹1 Cr</option>
              <option value="Above ₹1 Cr" style={styles.option}>Above ₹1 Cr</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            style={{
              ...styles.submitBtn,
              ...(submitting ? styles.submitBtnDisabled : {}),
            }}
            disabled={submitting}
          >
            {submitting ? "Submitting…" : "Submit Inquiry"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (onBack) {
                onBack();
              } else {
                window.location.href = "/";
              }
            }}
            style={{
              ...styles.actionBtnSecondary,
              marginTop: "0.75rem",
            }}
          >
            Back to Marketplace
          </button>
        </div>
      )}

      <footer style={styles.footer}>
        © 2026 vekyd.one@gmail.com – Nashik, Maharashtra
      </footer>
    </div>
  );
};

/* -------------------------------------------------------------
   Styles
   ------------------------------------------------------------- */
const styles = {
  wrapper: {
    maxWidth: "480px",
    margin: "1.75rem auto",
    backgroundColor: "#ffffff",
    borderRadius: "1rem",
    boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
    overflow: "hidden",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    color: "#1e293b",
  },
  hero: {
    background: "linear-gradient(135deg, #1e3a8a, #2563eb)",
    color: "#ffffff",
    padding: "2rem 1.5rem",
    textAlign: "center",
  },
  badge: {
    display: "inline-block",
    backgroundColor: "rgba(255,255,255,0.18)",
    color: "#ffffff",
    padding: "0.3rem 0.8rem",
    borderRadius: "9999px",
    fontSize: "0.78rem",
    marginTop: "0.6rem",
    letterSpacing: "0.02em",
  },
  offerBadge: {
    backgroundColor: "#fef08a",
    color: "#854d0e",
    border: "1px solid #fde047",
    padding: "0.6rem 1rem",
    borderRadius: "0.5rem",
    textAlign: "center",
    fontWeight: 600,
    fontSize: "0.9rem",
    margin: "1.25rem 1.5rem 0.25rem 1.5rem",
  },
  form: {
    padding: "1.5rem",
    backgroundColor: "#ffffff",
    display: "flex",
    flexDirection: "column",
  },
  field: {
    marginBottom: "1.1rem",
    display: "flex",
    flexDirection: "column",
  },
  label: {
    fontSize: "0.85rem",
    fontWeight: 600,
    marginBottom: "0.4rem",
    color: "#334155",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "0.7rem 0.85rem",
    border: "1.5px solid #cbd5e1",
    borderRadius: "0.5rem",
    fontSize: "0.95rem",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    outline: "none",
  },
  select: {
    width: "100%",
    boxSizing: "border-box",
    padding: "0.7rem 0.85rem",
    border: "1.5px solid #cbd5e1",
    borderRadius: "0.5rem",
    fontSize: "0.95rem",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    outline: "none",
    cursor: "pointer",
  },
  option: {
    backgroundColor: "#ffffff",
    color: "#0f172a",
  },
  submitBtn: {
    width: "100%",
    padding: "0.85rem",
    backgroundColor: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "0.5rem",
    fontSize: "1rem",
    fontWeight: 600,
    cursor: "pointer",
    marginTop: "0.75rem",
    transition: "background 0.2s",
  },
  submitBtnDisabled: {
    backgroundColor: "#94a3b8",
    cursor: "not-allowed",
  },
  card: {
    padding: "2.5rem 1.75rem",
    margin: "1.5rem",
    borderRadius: "0.75rem",
    textAlign: "center",
  },
  successCard: {
    backgroundColor: "#f0fdf4",
    color: "#166534",
    border: "1px solid #bbf7d0",
  },
  errorCard: {
    backgroundColor: "#fef2f2",
    color: "#991b1b",
    border: "1px solid #fecaca",
  },
  actionButtonGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  actionBtnWhatsApp: {
    display: "inline-block",
    width: "100%",
    boxSizing: "border-box",
    padding: "0.8rem",
    backgroundColor: "#25D366",
    color: "#ffffff",
    border: "none",
    borderRadius: "0.5rem",
    fontSize: "0.98rem",
    fontWeight: 700,
    textDecoration: "none",
    textAlign: "center",
    boxShadow: "0 4px 12px rgba(37, 211, 102, 0.25)",
  },
  actionBtnPrimary: {
    width: "100%",
    padding: "0.75rem",
    backgroundColor: "#166534",
    color: "#ffffff",
    border: "none",
    borderRadius: "0.5rem",
    fontSize: "0.95rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  actionBtnSecondary: {
    width: "100%",
    boxSizing: "border-box",
    padding: "0.75rem",
    backgroundColor: "#ffffff",
    color: "#334155",
    border: "1px solid #cbd5e1",
    borderRadius: "0.5rem",
    fontSize: "0.95rem",
    fontWeight: 600,
    cursor: "pointer",
    textAlign: "center",
  },
  footer: {
    backgroundColor: "#f8fafc",
    textAlign: "center",
    padding: "0.85rem",
    fontSize: "0.8rem",
    color: "#64748b",
    borderTop: "1px solid #e2e8f0",
  },
};

export default SponsorPage;