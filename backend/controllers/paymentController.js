
const { Cashfree } = require('cashfree-pg');
const { randomUUID } = require('crypto');

const User = require('../models/User');
const Payment = require('../models/Payment');
const sequelize = require('../util/database');

// Cashfree Sandbox configuration
const cashfree = new Cashfree(
    Cashfree.SANDBOX,
    process.env.CASHFREE_APP_ID,
    process.env.CASHFREE_SECRET_KEY
);

// Fixed prices controlled by the backend
const PLANS = {
    monthly: {
        amount: 49,
        duration: 'monthly'
    },
    yearly: {
        amount: 199,
        duration: 'yearly'
    }
};

// Cashfree API version
const API_VERSION = '2025-01-01';


// CREATE PAYMENT ORDER
exports.createOrder = async (req, res) => {
    try {
        const userId = req.user.id;
        const { plan } = req.body;

        // Validate selected plan
        if (!PLANS[plan]) {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription plan'
            });
        }

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Phone number is required by Cashfree
        if (!/^[0-9]{10}$/.test(user.phone || '')) {
            return res.status(400).json({
                success: false,
                message: 'Valid 10-digit phone number required'
            });
        }

        const selectedPlan = PLANS[plan];

        // NEW: Generate unique Cashfree order ID
        const orderId = `exp_${randomUUID().replace(/-/g, '')}`;

        // Create pending payment record
        const payment = await Payment.create({
            orderId,
            amount: selectedPlan.amount,
            subscriptionPlan: plan,
            status: 'PENDING',
            userId
        });

        // NEW: Create order with Cashfree
        const request = {
            order_id: orderId,
            order_amount: selectedPlan.amount,
            order_currency: 'INR',

            customer_details: {
                customer_id: String(user.id),
                customer_name: user.name,
                customer_email: user.email,
                customer_phone: user.phone
            },

            order_meta: {
               return_url:
                    `${process.env.FRONTEND_URL}/index.html?order_id={order_id}`
            }
        };

        const response = await cashfree.PGCreateOrder(request);
        const orderData = response.data;

        // Save Cashfree payment session ID
        await payment.update({
            paymentSessionId: orderData.payment_session_id
        });

        return res.status(201).json({
            success: true,
            message: 'Payment order created successfully',
            orderId,
            paymentSessionId: orderData.payment_session_id,
            amount: selectedPlan.amount,
            plan
        });

    } catch (err) {
        console.error('Create order error:', err.response?.data || err.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to create payment order'
        });
    }
};


// VERIFY PAYMENT
exports.verifyPayment = async (req, res) => {
    try {
        const userId = req.user.id;
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: 'Order ID is required'
            });
        }

        // Find payment belonging to this user
        const payment = await Payment.findOne({
            where: {
                orderId,
                userId
            }
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment order not found'
            });
        }

        // Prevent duplicate premium activation
        if (payment.status === 'SUCCESS') {
            return res.status(200).json({
                success: true,
                message: 'Payment already verified',
                premium: true
            });
        }

        // Fetch order status directly from Cashfree
        const response = await cashfree.PGFetchOrder(orderId);
        const orderData = response.data;

        // Verify amount and currency
        if (
            orderData.order_status !== 'PAID' ||
            Number(orderData.order_amount) !== Number(payment.amount) ||
            orderData.order_currency !== 'INR'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Payment is not successful or amount does not match',
                paymentStatus: orderData.order_status
            });
        }

        // NEW: Activate premium inside a database transaction
        await sequelize.transaction(async (transaction) => {

            // Lock payment row to prevent duplicate activation
            const lockedPayment = await Payment.findOne({
                where: {
                    id: payment.id,
                    userId
                },
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            // Check again after acquiring the lock
            if (lockedPayment.status === 'SUCCESS') {
                return;
            }

            const user = await User.findByPk(userId, {
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!user) {
                throw new Error('User not found');
            }

            // Extend from current expiry if premium is still active
            const now = new Date();

            const currentExpiry =
                user.isPremium &&
                user.premiumUntil &&
                new Date(user.premiumUntil) > now
                    ? new Date(user.premiumUntil)
                    : now;

            const newExpiry = new Date(currentExpiry);

            // Add one month or one year
            if (lockedPayment.subscriptionPlan === 'monthly') {
                newExpiry.setMonth(newExpiry.getMonth() + 1);
            } else {
                newExpiry.setFullYear(newExpiry.getFullYear() + 1);
            }

            await user.update({
                isPremium: true,
                premiumUntil: newExpiry,
                subscriptionPlan: lockedPayment.subscriptionPlan
            }, { transaction });

            await lockedPayment.update({
                status: 'SUCCESS',
                paidAt: new Date()
            }, { transaction });
        });

        return res.status(200).json({
            success: true,
            message: 'Payment verified. Premium activated!',
            premium: true
        });

    } catch (err) {
        console.error('Payment verification error:', err.response?.data || err.message);

        return res.status(500).json({
            success: false,
            message: 'Payment verification failed'
        });
    }
};
