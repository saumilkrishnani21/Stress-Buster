export default async function handler(req, res) {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  // Safe GET status check so you can verify keys in Chrome without exposing secrets
  if (req.method === 'GET') {
    return res.status(200).json({
      route: 'ok',
      hasKeyId: Boolean(keyId),
      keyPrefix: keyId ? keyId.slice(0, 9) : 'missing',
      hasSecret: Boolean(keySecret),
      vercelCountry: req.headers['x-vercel-ip-country'] || 'unknown'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!keyId || !keySecret) {
    return res.status(503).json({
      error: `Missing Vercel env vars (Key ID: ${Boolean(keyId)}, Secret: ${Boolean(keySecret)})`
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const vercelCountry = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
    const clientRegion = String(body.region || '').toUpperCase();
    const isIndia =
      process.env.RAZORPAY_FORCE_INR === '1' ||
      vercelCountry === 'IN' ||
      (!vercelCountry && clientRegion === 'IN');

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
      return res.status(400).json({
        error: order?.error?.description || order?.error?.code || 'Razorpay rejected the order'
      });
    }

    return res.status(200).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error creating Razorpay order' });
  }
}
