import axios from 'axios';

// M-Pesa API credentials from environment variables
const consumerKey = process.env.MPESA_CONSUMER_KEY;
const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
const shortcode = process.env.MPESA_SHORTCODE;
const passkey = process.env.MPESA_PASSKEY;

// M-Pesa API endpoints - Switched to production
const isProduction = process.env.NODE_ENV === 'production';
const tokenUrl = isProduction
  ? 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials'
  : 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
const stkPushUrl = isProduction
  ? 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest'
  : 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest';

// Function to get M-Pesa access token
const getAccessToken = async () => {
  if (!consumerKey || !consumerSecret) {
    throw new Error('M-Pesa consumer key or secret is missing from environment variables.');
  }
  const auth = 'Basic ' + Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  try {
    const response = await axios.get(tokenUrl, {
      headers: { 'Authorization': auth }
    });
    return response.data.access_token;
  } catch (error) {
    console.error('Failed to get M-Pesa access token:', error.response ? error.response.data : error.message);
    throw new Error('Could not retrieve M-Pesa access token.');
  }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  const { phoneNumber, amount } = req.body;

  if (!phoneNumber || !amount) {
    return res.status(400).json({ message: 'Phone number and amount are required.' });
  }

  if (!passkey || !shortcode) {
    return res.status(500).json({ message: 'M-Pesa passkey or shortcode is not configured.' });
  }
  
  try {
    const accessToken = await getAccessToken();
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

    const stkPushPayload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: phoneNumber,
      PartyB: shortcode,
      PhoneNumber: phoneNumber,
      CallBackURL: `https://pefak56church.top/api/mpesa/callback`,
      AccountReference: 'PEFA K56 Donation',
      TransactionDesc: 'Donation'
    };

    const response = await axios.post(stkPushUrl, stkPushPayload, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('STK Push initiated successfully:', response.data);
    res.status(200).json(response.data);
  } catch (error) {
    const errorMsg = error.response ? error.response.data : error.message;
    console.error('STK Push error:', errorMsg);
    res.status(500).json({ message: 'An error occurred during the STK push process.', details: errorMsg });
  }
}
