const bcrypt = require("bcrypt");
const db = require("../config/db");
const jwt = require("jsonwebtoken");

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000
});


const register = async (req, res) => {
    try {
        const { name, email: rawEmail, password } = req.body || {};
        const normalizedName = typeof name === "string" ? name.trim() : "";
        const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

        if (!normalizedName || !email || typeof password !== "string") {
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        if (normalizedName.length > 100 || email.length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            Buffer.byteLength(password, "utf8") < 12 ||
            Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Enter a valid name and email; password must be 12-72 bytes"
            });
        }

        // Check if email already exists
        const [existingUsers] = await db.promise().query(
            "SELECT id FROM users WHERE email = ?",
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Save user
        const [result] = await db.promise().query(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            [normalizedName, email, hashedPassword]
        );

        res.status(201).json({
            message: "User registered successfully",
            userId: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "Email already registered" });
        }
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

const login = async (req, res) => {
    try {
        const { email: rawEmail, password } = req.body || {};
        const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

        // Check required fields
        if (!email || typeof password !== "string") {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }
        if (email.length > 150 || Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({ message: "Email or password is too long" });
        }

        // Find user
        const [users] = await db.promise().query(
            "SELECT id, email, password FROM users WHERE email = ?",
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        // Compare password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Create JWT token
        const token = jwt.sign(
            {
                userId: user.id,
                email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.cookie("todo_token", token, cookieOptions());
        res.status(200).json({ message: "Login successful" });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

const logout = (req, res) => {
    res.clearCookie("todo_token", cookieOptions());
    res.status(200).json({ message: "Logout successful" });
};

module.exports = {
    register,
    login,
    logout
};