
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
    throw new Error("MONGO_URI is missing in .env");
}

if (isProduction) {
    app.set("trust proxy", 1);
}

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
            secure: true,
            sameSite: "lax",
            maxAge: 14 * 24 * 60 * 60 * 1000
        }
    })
);

// Basic same-origin protection for data-changing requests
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

// Serve only frontend assets
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/js", express.static(path.join(__dirname, "js")));
app.use("/images", express.static(path.join(__dirname, "images")));

// HTML pages
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"));
});

app.get("/login.html", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"));
});

app.get("/customer.html", (req, res) => {
    res.sendFile(path.join(__dirname, "customer.html"));
});

app.get("/rooms.html", (req, res) => {
    res.sendFile(path.join(__dirname, "rooms.html"));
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
    console.error(error);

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

// Start server after database connection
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
        process.exit(1);
    });
