
const { DataTypes } = require('sequelize');
const sequelize = require('../util/database');

const Payment = sequelize.define('payment', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true
    },

    // Cashfree order ID
    orderId: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },

    // Cashfree payment ID (available after successful payment)
    paymentId: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true
    },

    // Payment amount
    amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },

    // Payment status
    status: {
        type: DataTypes.ENUM(
            'PENDING',
            'SUCCESS',
            'FAILED',
            'CANCELLED'
        ),
        defaultValue: 'PENDING',
        allowNull: false
    },

    // Cashfree payment session ID
    paymentSessionId: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    // Selected subscription plan
    subscriptionPlan: {
        type: DataTypes.ENUM('monthly', 'yearly'),
        allowNull: false
    },

    // Payment completion date
    paidAt: {
        type: DataTypes.DATE,
        allowNull: true
    }
});

module.exports = Payment;
