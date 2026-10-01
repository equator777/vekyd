/*  SponsorPage.jsx  */
import React, { useEffect, useState } from "react";

/* -------------------------------------------------------------
   CONFIGURATION
   ------------------------------------------------------------- */
const WEBHOOK_ENDPOINT = "https://acquire-suffering-flame.ngrok-free.dev/webhook-test/lead-submit";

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
const SponsorPage = () => {
  const query = useQueryParams();

  /* ---------- UI state ---------- */
  const [headline, setHeadline] = useState("Exclusive Nashik Property Inquiry");
  const [showOffer, setShowOffer] = useState(false);
  const [offerCode, setOfferCode] = useState("");
  const [formData, setFormData] = useState({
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
  });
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

  /* ---------- Submit handler ---------- */
  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    console.log("--> 1. SUBMIT INITIATED. Data:", formData);

    // Validation checks inside the handler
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
        alert(`Missing field: Please select or enter your ${item.name}`);
        console.warn(`Stopped: ${item.name} is empty`);
        return;
      }
    }

    const digitsOnly = formData.whatsapp.replace(/\D/g, "");
    if (digitsOnly.length < 10) {
      alert("Please enter a valid 10-digit mobile number for WhatsApp.");
      return;
    }

    setSubmitting(true);
    console.log("--> 2. SENDING PAYLOAD TO:", WEBHOOK_ENDPOINT);

    try {
      const resp = await fetch(WEBHOOK_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify(formData),
      });

      console.log("--> 3. Response Status Code:", resp.status);

      if (!resp.ok) {
        throw new Error(`Server returned code: ${resp.status}`);
      }

      setResponse({
        type: "success",
        msg: "Thank you! Your inquiry has been registered. Our property coordinator will reach out on WhatsApp shortly.",
      });
    } catch (err) {
      console.error("Fetch failed with error:", err);
      setResponse({
        type: "error",
        msg: "Could not reach the automation webhook. Please check connection or try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- Render ---------- */
  return (
    <div style={styles.wrapper}>
      <section style={styles.hero}>
        <h1 style={{ margin: 0, fontSize: "1.5rem" }}>{headline}</h1>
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
          {response.msg}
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
              style={styles.input}
              value={formData.propertyType}
              onChange={handleChange}
            >
              <option value="">Select…</option>
              <option value="1 BHK">1 BHK</option>
              <option value="2 BHK">2 BHK</option>
              <option value="3 BHK">3 BHK</option>
              <option value="Row House / Villa">Row House / Villa</option>
              <option value="NA Residential Plot">NA Residential Plot</option>
              <option value="Commercial Space">Commercial Space</option>
            </select>
          </div>

          <div style={styles.field}>
            <label htmlFor="locality" style={styles.label}>
              Preferred Nashik Locality *
            </label>
            <select
              id="locality"
              name="locality"
              style={styles.input}
              value={formData.locality}
              onChange={handleChange}
            >
              <option value="">Select…</option>
              <option value="Gangapur Road">Gangapur Road</option>
              <option value="Indira Nagar">Indira Nagar</option>
              <option value="Govind Nagar">Govind Nagar</option>
              <option value="Nashik Road">Nashik Road</option>
              <option value="Pathardi Phata">Pathardi Phata</option>
              <option value="Panchavati">Panchavati</option>
              <option value="Other / Flexible">Other / Flexible</option>
            </select>
          </div>

          <div style={styles.field}>
            <label htmlFor="budget" style={styles.label}>
              Budget Range *
            </label>
            <select
              id="budget"
              name="budget"
              style={styles.input}
              value={formData.budget}
              onChange={handleChange}
            >
              <option value="">Select…</option>
              <option value="Under ₹30 Lakhs">Under ₹30 Lakhs</option>
              <option value="₹30L - ₹50L">₹30L - ₹50L</option>
              <option value="₹50L - ₹75L">₹50L - ₹75L</option>
              <option value="₹75L - ₹1 Cr">₹75L - ₹1 Cr</option>
              <option value="Above ₹1 Cr">Above ₹1 Cr</option>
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
        </div>
      )}

      <footer style={styles.footer}>
        © 2026 vekyd.one@gmail.com – Nashik, Maharashtra
      </footer>
    </div>
  );
};

/* -------------------------------------------------------------
   Inline styles
   ------------------------------------------------------------- */
const styles = {
  wrapper: {
    maxWidth: "460px",
    margin: "1.5rem auto",
    background: "#fff",
    borderRadius: "0.75rem",
    boxShadow: "0 4px 20px rgba(0,0,0,.08)",
    overflow: "hidden",
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: "#333",
  },
  hero: {
    background: "linear-gradient(135deg, #0d47a1, #1976d2)",
    color: "#fff",
    padding: "1.75rem 1.5rem",
    textAlign: "center",
  },
  badge: {
    display: "inline-block",
    background: "rgba(255,255,255,.18)",
    padding: "0.25rem 0.75rem",
    borderRadius: "0.5rem",
    fontSize: "0.8rem",
    marginTop: "0.5rem",
  },
  offerBadge: {
    background: "#ffeb3b",
    color: "#212121",
    padding: "0.5rem 1rem",
    borderRadius: "0.5rem",
    textAlign: "center",
    fontWeight: 600,
    margin: "1rem",
  },
  form: {
    padding: "1.5rem",
    display: "flex",
    flexDirection: "column",
  },
  field: {
    marginBottom: "1rem",
    display: "flex",
    flexDirection: "column",
  },
  label: {
    fontSize: "0.85rem",
    fontWeight: 600,
    marginBottom: "0.35rem",
    color: "#475569",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "0.6rem 0.75rem",
    border: "1px solid #cbd5e1",
    borderRadius: "0.4rem",
    fontSize: "0.95rem",
  },
  submitBtn: {
    width: "100%",
    padding: "0.75rem",
    background: "#1976d2",
    color: "#fff",
    border: "none",
    borderRadius: "0.4rem",
    fontSize: "1rem",
    fontWeight: 600,
    cursor: "pointer",
    marginTop: "0.5rem",
  },
  submitBtnDisabled: {
    background: "#90a4ae",
    cursor: "not-allowed",
  },
  card: {
    padding: "2rem 1.5rem",
    margin: "1.5rem",
    borderRadius: "0.5rem",
    textAlign: "center",
  },
  successCard: {
    background: "#e8f5e9",
    color: "#2e7d32",
    border: "1px solid #a5d6a7",
  },
  errorCard: {
    background: "#ffebee",
    color: "#c62828",
    border: "1px solid #ef9a9a",
  },
  footer: {
    background: "#fafafa",
    textAlign: "center",
    padding: "0.75rem",
    fontSize: "0.8rem",
    color: "#777",
    borderTop: "1px solid #f1f5f9",
  },
};

export default SponsorPage;