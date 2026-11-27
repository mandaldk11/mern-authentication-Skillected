import express from 'express'
import 'dotenv/config'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import connectDb from './services/dbConnection.js'
import authRouter from './routes/authRoutes.js'
import limiter from './services/rateLimiting.js'
import userRouter from './routes/userRoutes.js'

const app = express()
const PORT = process.env.PORT || 5001;

//Database connection-
connectDb()


//middleware
app.use(express.json())
app.use(cookieParser())
app.use(cors({ credentials: true }))
    //rate limiter middleware-
    // app.use(limiter) // global level limiting
    // app.set('trust proxy', 1); //1. CRITICAL: Trust proxy if you are behind a reverse proxy/load balancer
    //  (Use true, or '1' depending on your infrastructure setup)


//Api endpoints-
app.get('/', (req, res) => {
    res.send("hi from server")
})

// app.use('/api/v1/auth', limiter,authRouter) //route level limiting
app.use('/api/v1/auth', authRouter)
app.use('/api/v1/user', userRouter)

app.listen(PORT, () => {
    console.log(`server is running at port ${PORT}`);

})