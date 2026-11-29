export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(503).json({ error: 'Razorpay keys not configured' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    // Detect country automatically from Vercel's built-in geo header, falling back to browser timezone hint
    const vercelCountry = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
    const clientRegion = String(body.region || '').toUpperCase();
    const isIndia =
      process.env.RAZORPAY_FORCE_INR === '1' ||
      vercelCountry === 'IN' ||
      (!vercelCountry && clientRegion === 'IN');

    // India: ₹499 INR (49900 paise — unlocks UPI, GPay, PhonePe, Paytm & Indian cards)
    // Global: $4.99 USD (499 cents — international Visa/Mastercard/Amex)
    const currency = isIndia ? 'INR' : 'USD';
    const amount = isIndia ? 49900 : 499;

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount,
        currency,
        receipt: `sb_${Date.now()}`,
        notes: {
          product: 'Stress Buster Curated 30-Day Solution (1 Question)',
          region: isIndia ? 'IN' : 'GLOBAL'
        }
      })
    });

    const order = await rzpRes.json();
    if (!rzpRes.ok) {
      return res.status(400).json({ error: order?.error?.description || 'Could not create Razorpay order' });
    }

    return res.status(200).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId
    });
  } catch (err) {
    return res.status(500).json({ error: 'Order creation failed' });
  }
}
