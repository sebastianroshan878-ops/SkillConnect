const crypto = require('crypto');

/**
 * SkillConnect Cashfree Easy Split Service
 * Handles marketplace payments with split settlements between SkillConnect and service providers.
 *
 * Mode:
 *  - 'DEMO': Realistic sandbox simulation with zero live merchant dependencies.
 *  - 'LIVE': Direct integration with Cashfree Easy Split REST APIs (v2023-08-01).
 */
class CashfreeService {
  constructor() {
    this.mode = process.env.PAYMENT_GATEWAY_MODE || 'DEMO';
    this.appId = process.env.CASHFREE_APP_ID || '';
    this.secretKey = process.env.CASHFREE_SECRET_KEY || '';
    this.apiVersion = process.env.CASHFREE_API_VERSION || '2023-08-01';
    this.environment = process.env.CASHFREE_ENV || 'SANDBOX'; // 'SANDBOX' | 'PRODUCTION'
    this.baseUrl =
      this.environment === 'PRODUCTION'
        ? 'https://api.cashfree.com/pg'
        : 'https://sandbox.cashfree.com/pg';
  }

  isLive() {
    return this.mode === 'LIVE' && Boolean(this.appId && this.secretKey);
  }

  /**
   * Calculate Uber-style marketplace split
   * @param {number} baseServiceCharge - Amount earned by provider (e.g. ₹500)
   * @param {object} commissionSetting - Configured commission settings
   */
  calculateSplit(baseServiceCharge = 500, commissionSetting = null) {
    const serviceCharge = Number(baseServiceCharge) || 500;
    let platformFee = 30; // default ₹30 fixed fee

    if (commissionSetting) {
      if (commissionSetting.type === 'percentage') {
        const pct = commissionSetting.percentageRate || 6;
        platformFee = Math.round((serviceCharge * pct) / 100);
      } else if (commissionSetting.defaultRate !== undefined) {
        platformFee = Number(commissionSetting.defaultRate);
      }
    }

    const totalCustomerAmount = serviceCharge + platformFee;
    const providerShare = serviceCharge;
    const platformShare = platformFee;
    const splitPercentage = totalCustomerAmount > 0 ? Number(((providerShare / totalCustomerAmount) * 100).toFixed(2)) : 0;

    return {
      serviceCharge,
      platformFee,
      totalCustomerAmount,
      providerShare,
      platformShare,
      splitPercentage,
      currency: 'INR'
    };
  }

  /**
   * Create or Register a Vendor for Easy Split (Provider)
   */
  async registerVendor({ providerId, name, email, phone, bankDetails, upiId }) {
    const vendorId = `CF_VND_${providerId.toString().slice(-8)}`;

    if (!this.isLive()) {
      // Demo Mode response
      return {
        success: true,
        isDemo: true,
        vendorId,
        status: 'active',
        settlementMode: upiId ? 'upi' : 'bank_account',
        message: 'Demo vendor registered successfully for Easy Split marketplace settlements.',
        details: {
          vendorId,
          name,
          email,
          phone,
          accountNumber: bankDetails?.accountNumber ? `••••${bankDetails.accountNumber.slice(-4)}` : '••••1234',
          upiId: upiId || 'provider@okhdfcbank'
        }
      };
    }

    // LIVE Cashfree API call
    try {
      const response = await fetch(`${this.baseUrl}/orders/split/vendors`, {
        method: 'POST',
        headers: {
          'x-client-id': this.appId,
          'x-client-secret': this.secretKey,
          'x-api-version': this.apiVersion,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          vendor_id: vendorId,
          name: name,
          email: email,
          phone: phone,
          verify_account: false,
          settlement_cycle_id: 1,
          bank_account: bankDetails?.accountNumber
            ? {
                account_number: bankDetails.accountNumber,
                account_holder: bankDetails.accountHolderName || name,
                ifsc: bankDetails.ifsc
              }
            : undefined,
          upi: upiId ? { vpa: upiId, account_holder: name } : undefined
        })
      });

      const data = await response.json();
      return {
        success: response.ok,
        isDemo: false,
        vendorId,
        data
      };
    } catch (error) {
      console.error('[CashfreeService] Error creating vendor:', error);
      throw error;
    }
  }

  /**
   * Create Easy Split Order
   */
  async createSplitOrder({
    orderId,
    bookingNumber,
    customer,
    provider,
    splitBreakdown
  }) {
    const { totalCustomerAmount, providerShare, platformShare } = splitBreakdown;
    const vendorId = `CF_VND_${provider._id ? provider._id.toString().slice(-8) : String(provider).slice(-8)}`;

    if (!this.isLive()) {
      // Demo Mode: Generate realistic Cashfree order response with Easy Split details
      const paymentSessionId = `session_demo_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
      return {
        success: true,
        isDemo: true,
        gateway: 'DEMO',
        orderId,
        paymentSessionId,
        orderAmount: totalCustomerAmount,
        currency: 'INR',
        breakdown: splitBreakdown,
        splitDetails: {
          vendors: [
            {
              vendorId,
              amount: providerShare,
              note: `Direct provider share for booking #${bookingNumber}`
            }
          ],
          platformShare: platformShare,
          platformNote: 'SkillConnect marketplace commission retained'
        },
        checkoutUrl: `https://checkout.cashfree.com/demo?order_id=${orderId}`
      };
    }

    // LIVE Mode
    try {
      const orderPayload = {
        order_id: orderId,
        order_amount: totalCustomerAmount,
        order_currency: 'INR',
        customer_details: {
          customer_id: customer._id.toString(),
          customer_name: customer.name,
          customer_email: customer.email,
          customer_phone: customer.phone || '9876543210'
        },
        order_meta: {
          return_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/customer/bookings?order_id={order_id}`
        },
        order_splits: [
          {
            vendor_id: vendorId,
            amount: providerShare
          }
        ],
        order_note: `SkillConnect Booking #${bookingNumber}`
      };

      const response = await fetch(`${this.baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'x-client-id': this.appId,
          'x-client-secret': this.secretKey,
          'x-api-version': this.apiVersion,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderPayload)
      });

      const data = await response.json();
      return {
        success: response.ok,
        isDemo: false,
        gateway: 'CASHFREE',
        data
      };
    } catch (error) {
      console.error('[CashfreeService] Error creating order:', error);
      throw error;
    }
  }

  /**
   * Verify Cashfree Webhook Signature
   */
  verifyWebhook(rawBody, signature, timestamp) {
    if (!this.isLive()) return true;

    try {
      const signaturePayload = `${timestamp}${rawBody}`;
      const expectedSignature = crypto
        .createHmac('sha256', this.secretKey)
        .update(signaturePayload)
        .digest('base64');

      return expectedSignature === signature;
    } catch (err) {
      console.error('[CashfreeService] Signature verification failed:', err);
      return false;
    }
  }
}

module.exports = new CashfreeService();

