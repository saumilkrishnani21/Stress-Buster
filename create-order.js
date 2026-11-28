export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(503).json({ error: 'Razorpay keys not configured' });
  }

  // Defaults to $4.99 USD (499 cents).
  // Tip: If international USD is not enabled yet on Razorpay, set RAZORPAY_CURRENCY=INR and RAZORPAY_AMOUNT=41900 in Vercel.
  const currency = (process.env.RAZORPAY_CURRENCY || 'USD').toUpperCase();
  const amount = parseInt(process.env.RAZORPAY_AMOUNT || (currency === 'INR' ? '41900' : '499'), 10);

  try {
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
        notes: { product: 'Stress Buster Curated 30-Day Solution (1 Question)' }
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
