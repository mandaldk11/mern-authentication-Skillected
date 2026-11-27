import bcrypt from 'bcryptjs'
import User from "../models/user.model.js";
import jwt from 'jsonwebtoken'
import transPorter from '../services/nodemailer.js';

//Register controller-

export const register = async(req, res) => {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(401).json({ success: false, message: "Missing Details..." })
    }

    try {
        const isUserExist = await User.findOne({ email });
        if (isUserExist) {
            return res.status(401).json({ success: false, message: "User already exists..." })
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        // Create user--
        //Method-1- 
        //  const newUser = await User.create({ username, email, password: hashedPaaword }); // Note-- this create() method  will create and save automatically

        // OR---------Method-2

        const newUser = new User({ username, email, password: hashedPassword })
        await newUser.save();

        //generate token-
        const token = jwt.sign({ id: newUser._id }, process.env.SECRET_KEY, { expiresIn: "7d" })
            //set token in  cookie at res object-
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV == "production",
            sameSite: process.env.NODE_ENV == "production" ? 'none' : "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000 //7days
        })

        //sending welcome email-
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: email,
            subject: "Welcome to Dharmendra Auth",
            text: `Welcome to Dharmendra mern-auth your account has been created with this mail for demo ${email}`
        }

        await transPorter.sendMail(mailOptions);
        return res.status(201).json({ success: true, message: "User created successfully..." })


    } catch (error) {
        return res.status(401).json({ success: false, message: error.message })
    }
}

// login controller-

export const login = async(req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(401).json({ success: false, message: 'email and password are required' })
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(500).json({ success: false, message: 'Invalid email...' })
        }

        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) {
            return res.status(500).json({ success: false, message: 'Invalid password...' })
        }
        //generate token-
        const token = jwt.sign({ id: user._id }, process.env.SECRET_KEY, { expiresIn: "7d" })
            //set token in  cookie-
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV == "production",
            sameSite: process.env.NODE_ENV == "production" ? 'none' : "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000 //7d
        })
        return res.status(201).json({ success: true, message: "User login successfully..." })



    } catch (error) {
        return res.status(401).json({ success: false, message: error.message })
    }
}

//logout - 

export const logout = async(req, res) => {
    try {
        res.clearCookie('token', {
            httpOnly: true,
            secure: process.env.NODE_ENV == "production",
            sameSite: process.env.NODE_ENV == "production" ? 'none' : "strict",
            // maxAge: 7 * 24 * 60 * 60 * 1000 //7d -- its not required while clearing the cookies
        })
        return res.status(201).json({ success: true, message: "logout sucessfully..." })
    } catch (error) {
        return res.status(401).json({ success: false, message: error.message })
    }
}

// sent verification otp to users email-

export const sendVerifyOtp = async(req, res) => {
    try {
        const { userId } = req.body;
        const user = await User.findById(userId)
            // if user verified already-
        if (user.isAccountVerified) {
            return res.status(400).json({ success: false, message: "user already verified" })
        }
        //create otp-
        const otp = String(Math.floor(Math.random() * 90000 + 10000));
        // set in user doc-
        user.verifyOtp = otp;
        //set user otp expiry time-
        user.verifyOtpExpireAt = Date.now() + 24 * 60 * 60 * 1000;
        await user.save() // save user to db

        //sending welcome email-
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: user.email,
            subject: "Account verification otp bt Dharmendra Auth",
            text: `this is your otp for verification  ${otp}`
        }

        await transPorter.sendMail(mailOptions);
        return res.status(200).json({ success: true, message: "otp sent successfully to your email" })


    } catch (error) {
        return res.status(400).json({ success: false, message: error.message })

    }
}

// variefy email controller-

export const verifyEmail = async(req, res) => {
    const { userId, otp } = req.body;
    if (!userId || !otp) {
        return res.status(401).json({ success: false, message: "missing Details" })
    }

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(401).json({ success: false, message: "user not found" })
        }
        // matching otp-
        if (user.verifyOtp === '' || user.verifyOtp !== otp) {
            return res.status(401).json({ success: false, message: "invalid otp..." })
        }

        // check otp expiry---
        if (user.verifyOtpExpireAt < Date.now()) {
            return res.status(401).json({ success: false, message: "otp expire..." })
        }

        // means user is verified so set it as true
        user.isAccountVerified = true;

        // reset verifyOtp and expiry time using standard semicolons
        user.verifyOtp = "";
        user.verifyOtpExpireAt = 0;

        await user.save();

        return res.status(200).json({ success: true, message: "Email verified successfully" })

    } catch (error) {
        return res.status(401).json({ success: false, message: error.message })
    }
}

// check is user Authenticated or not--

export const isAuthenticated = async(req, res) => {
    try {
        return res.json({ success: true })

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message })
    }
}


// send password Reset otp-

export const sendResetOtp = async(req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.json({ success: false, message: "Email is required..." })
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({ success: false, message: "User not found..." })
        }

        //create otp-
        const otp = String(Math.floor(Math.random() * 90000 + 10000));
        // set in user doc-
        user.resetOtp = otp;
        //set user otp expiry time-
        user.resetOtpExpireAt = Date.now() + 15 * 60 * 60 * 1000; //15 minutes
        await user.save() // save user to db

        //sending reset otp email-
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: user.email,
            subject: "Password reset otp",
            text: `this is your otp for passwors reset-  ${otp}`
        }

        await transPorter.sendMail(mailOptions);
        return res.json({ success: false, message: "otp sent to your email..." })



    } catch (error) {
        return res.json({ success: false, message: error.message })
    }

}

// reset user password-

export const resetPassword = async(req, res) => {
    const { email, otp, newPassword } = req.body
    if (!email || !otp || !newPassword) {
        return res.json({ success: false, message: "email,otp and password is required..." })
    }

    try {
        const user = await User.findOne({ email })
        if (!user) {
            return res.json({ success: false, message: "user not found !" })
        }

        if (user.resetOtp === "" || user.resetOtp != otp) {
            return res.json({ success: false, message: "invalid otp !" })
        }

        if (user.resetOtpExpireAt < Date.now()) {
            return res.json({ success: false, message: " otp expired!" })
        }

        // now save new password to db-
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword
        user.resetOtp = "",
            user.resetOtpExpireAt = 0
        await user.save();

        return res.json({ success: false, message: "password has been reset successfully..." })

    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}