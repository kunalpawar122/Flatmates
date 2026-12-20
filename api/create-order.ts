interface ApiRequest {
  method?: string;
  body?: {
    userId?: string;
    userEmail?: string;
  };
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(200).json({
      mode: 'unconfigured',
      message:
        'Razorpay credentials (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) are not configured on the server.',
    });
  }

  const userId = req.body?.userId || 'anonymous';
  const receipt = `rm_${String(userId).slice(0, 12)}_${Date.now()}`;

  try {
    const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: 20000, // ₹200 in paise
        currency: 'INR',
        receipt,
        notes: {
          userId,
          userEmail: req.body?.userEmail || '',
          plan: 'roommate_pro_monthly',
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      return res.status(502).json({ error: `Razorpay order creation failed: ${errText}` });
    }

    const order = (await rzpRes.json()) as { id: string; amount: number; currency: string };

    return res.status(200).json({
      mode: 'razorpay',
      keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
