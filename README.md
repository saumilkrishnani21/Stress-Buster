# Stress Buster — Launch Package (Vercel + Gemini + Razorpay)

## Files Included
- `index.html` — Complete mobile-first Stress Buster web app (PWA-ready)
- `manifest.json`, `icon.svg`, `sw.js` — Android "Install App" & PWABuilder support
- `api/calm-reply.js` — Live Gemini API backend (English & Hindi free + 30-day curated solutions)
- `api/create-order.js` — Creates a live Razorpay order ($4.99 USD or INR equivalent)
- `api/verify-payment.js` — Verifies Razorpay payment signature securely on the server
- `vercel.json` — Deployment config

## Environment Variables to Add in Vercel
1. `GEMINI_API_KEY` — From Google AI Studio
2. `RAZORPAY_KEY_ID` — From Razorpay Dashboard -> Account & Settings -> API Keys
3. `RAZORPAY_KEY_SECRET` — From Razorpay Dashboard -> Account & Settings -> API Keys

### Optional (If International USD is not enabled yet on Razorpay)
4. `RAZORPAY_CURRENCY` = `INR`
5. `RAZORPAY_AMOUNT` = `41900` (₹419.00 in paise, approx. $4.99 USD)
