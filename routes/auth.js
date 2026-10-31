
const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../modules/user");

const router = express.Router();

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Please log in first."
        });
    }

    next();
}

// REGISTER
router.post("/register", async (req, res, next) => {
    try {
        const { name, email, phone, password } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                message: "Password must be 8-72 characters."
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: cleanEmail,
            phone: phone.trim(),
            password: hashedPassword
        });

        req.session.regenerate((error) => {
            if (error) return next(error);

            req.session.userId = user._id.toString();

            res.status(201).json({
                message: "Registration successful!",
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone
                }
            });
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already registered."
            });
        }

        next(error);
    }
});

// LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        req.session.regenerate((err) => {
            if (err) {
                return res.status(500).json({
                    message: "Could not create session."
                });
            }

            req.session.userId = user._id;

            res.json({
                message: "Login successful.",
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email
                }
            });
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed."
        });
    }
});

// LOGOUT
router.post("/logout", requireAuth, (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie("luxe.sid");

        res.json({
            message: "Logged out successfully."
        });
    });
});

// CHECK LOGIN
router.get("/me", requireAuth, async (req, res, next) => {
    try {
        const user = await User.findById(req.session.userId)
            .select("name email phone");

        if (!user) {
            return res.status(401).json({
                message: "User not found."
            });
        }

        res.json({ user });

    } catch (error) {
        next(error);
    }
});

router.requireAuth = requireAuth;

module.exports = router;
