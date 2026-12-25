const User = require("../models/User");
const bcrypt = require('bcrypt');
const saltRounds = 99;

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

        //encrypt
        const hash = await bcrypt.hash(password, saltRounds);

        // Create new user
        const newUser = await User.create({
            name,
            email,
            password: hash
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

exports.signin = async (req, res)=>{
    try{
        const { email, password} = req.body;

         // Check if user already exists
        const existingUser = await User.findOne({
            where: { email }
        });

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        
        const isMatch = await bcrypt.compare(password, existingUser.password);
            
        if(!isMatch){
             return res.status(401).json({
                success: false,
                message: 'User not authorized'
            });
        }            
        
        res.status(201).json({
            success: true,
            message: 'User login sucessful',
            user: existingUser
        });
    }catch(err){
        res.status(500).send({ success: false, error: err.message })
    }
}