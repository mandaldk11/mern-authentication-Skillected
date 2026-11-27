import { rateLimit } from 'express-rate-limit'

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    message: "You have reached at max no of attempts please try after 15 min"

})

export default limiter