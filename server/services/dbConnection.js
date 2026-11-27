import mongoose from "mongoose";

const connectDb = async() => {
    try {
        await mongoose.connect(`${process.env.MONGO_URI}/mern-auth`)
        console.log('database connected');

    } catch (error) {
        console.log(`database connection error ${error.message}`);

    }

}

export default connectDb;