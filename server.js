
require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const MongoStore = require("connect-mongo");

const connectDB = require("./db/db");

const authRoutes = require("./routes/auth");
const customerRoutes = require("./routes/customer");
const roomRoutes = require("./routes/rooms");
const bookingRoutes = require("./routes/bookings");

const app = express();

const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";

if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing.");
}

if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is missing.");
}

// Vercel proxy configuration
app.set("trust proxy", 1);

// Security headers
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
            styleSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://cdn.jsdelivr.net",
                "https://fonts.googleapis.com"
            ],
            fontSrc: [
                "'self'",
                "https://fonts.gstatic.com",
                "https://cdn.jsdelivr.net",
                "data:"
            ],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"]
        }
    }
}));

app.use(express.json({ limit: "20kb" }));

app.use(express.urlencoded({
    extended: false,
    limit: "20kb"
}));

// Serve frontend files locally.
// Vercel serves files from the public folder separately.
app.use(express.static(path.join(__dirname, "public")));

// Connect to MongoDB before handling requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

// MongoDB-backed sessions
app.use(
    session({
        name: "luxe.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,

        store: MongoStore.create({
            mongoUrl: process.env.MONGO_URI,
            collectionName: "sessions",
            ttl: 14 * 24 * 60 * 60
        }),

        cookie: {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            maxAge: 14 * 24 * 60 * 60 * 1000
        }
    })
);

// Basic same-origin protection
app.use((req, res, next) => {
    const methods = ["POST", "PUT", "PATCH", "DELETE"];

    if (!methods.includes(req.method)) {
        return next();
    }

    const origin = req.get("origin");

    if (origin) {
        const expectedOrigin =
            `${req.protocol}://${req.get("host")}`;

        if (origin !== expectedOrigin) {
            return res.status(403).json({
                message: "Request origin not allowed."
            });
        }
    }

    next();
});

// API routes
app.use("/api/auth", authRoutes);

app.use(
    "/api/customer",
    authRoutes.requireAuth,
    customerRoutes
);

app.use(
    "/api/rooms",
    authRoutes.requireAuth,
    roomRoutes
);

app.use(
    "/api/bookings",
    authRoutes.requireAuth,
    bookingRoutes
);

// Unknown API route
app.use("/api", (req, res) => {
    res.status(404).json({
        message: "API endpoint not found."
    });
});

// Error handler
app.use((error, req, res, next) => {
    console.error("Application error:", error);

    if (res.headersSent) {
        return next(error);
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            message: "Please check the information entered."
        });
    }

    res.status(500).json({
        message: isProduction
            ? "Something went wrong. Please try again."
            : error.message
    });
});

// Local development only
if (require.main === module) {
    connectDB()
        .then(() => {
            app.listen(PORT, () => {
                console.log(
                    `Luxe Stay running at http://localhost:${PORT}`
                );
            });
        })
        .catch((error) => {
            console.error("Server startup failed:", error.message);
            process.exitCode = 1;
        });
}

// Export for Vercel
module.exports = app;