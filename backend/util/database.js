const { Sequelize } = require('sequelize');


const sequelize = new Sequelize('expensetracker', 'root', '123456', {
    host: 'localhost',
    dialect: 'mysql',
    port: 3306
});

(async () => {
    try {
        await sequelize.authenticate();
        console.log("Connection to the Database has been created");
    } catch (err) {
        console.log(err);
    }
})();


module.exports = sequelize;