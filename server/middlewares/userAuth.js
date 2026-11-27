import jwt from 'jsonwebtoken'

const userAuth = async(req, res, next) => {
    //extract token from cookies--
    const { token } = req.cookies;
    if (!token) {
        return res.status(404).json({ success: false, message: "Not Authorize login again..." })
    }

    try {
        const tokenDecoded = jwt.verify(token, process.env.SECRET_KEY);
        //tokenDecoded object contain id key because we passed it during token creation  const token = jwt.sign({ id: newUser._id }, process.env.SECRET_KEY, { expiresIn: "7d" })

        if (tokenDecoded.id) {
            //we add userId property because we used userId in sendVerifyOtp and othe controller fn
            req.body = req.body || {};
            req.body.userId = tokenDecoded.id
        } else {
            return res.status(404).json({ success: false, message: "Not Authorize login again..." })
        }

        next()

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message })
    }
}

export default userAuth