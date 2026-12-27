
const { Sequelize } = require('sequelize');

// NEW: Read database credentials from environment variables
const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST || 'localhost',
        dialect: 'mysql',
        port: process.env.DB_PORT || 3306
    }
);

// Existing database authentication
(async () => {
    try {
        await sequelize.authenticate();
        console.log("Connection to the Database has been created");
    } catch (err) {
        console.log(err);
    }
})();

module.exports = sequelize;
