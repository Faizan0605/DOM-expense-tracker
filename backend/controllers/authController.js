const User = require("../models/User");


exports.signup = async (req, res)=>{
    try{
        const {name, email, password} = req.body;

         // Check if user already exists
        const existingUser = await User.findOne({
            where: { email }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Create new user
        const newUser = await User.create({
            name,
            email,
            password
        });

        res.status(201).json({
            success: true,
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email
            }
        });
    }catch(err){
        res.status(500).send({ success: false, error: err.message })
    }
}