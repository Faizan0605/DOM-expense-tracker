
const { DataTypes } = require('sequelize');
const sequelize = require('../util/database');

const User = sequelize.define('user', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        allowNull: false,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    email: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    },

    // NEW: Phone number required for Cashfree payments
    phone: {
        type: DataTypes.STRING(10),
        allowNull: false,
        unique: true
    },

    password: {
        type: DataTypes.STRING,
        allowNull: false
    },

    isPremium: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: false
    },

    premiumUntil: {
        type: DataTypes.DATE,
        allowNull: true
    },

    subscriptionPlan: {
        type: DataTypes.ENUM('monthly', 'yearly'),
        allowNull: true
    }
});

module.exports = User;
