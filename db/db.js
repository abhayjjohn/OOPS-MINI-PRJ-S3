
const mongoose = require("mongoose");

let connectionPromise;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!connectionPromise) {
        connectionPromise = mongoose.connect(process.env.MONGO_URI, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 10000
        })
        .then((connection) => {
            console.log("MongoDB connected successfully!");
            return connection.connection;
        })
        .catch((error) => {
            connectionPromise = null;
            console.error("MongoDB connection failed:", error.message);
            throw error;
        });
    }

    return connectionPromise;
};

module.exports = connectDB;
