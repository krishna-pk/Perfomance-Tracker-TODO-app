const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

require("dotenv").config();

const db = require("./config/db");
const authRoutes = require("./routes/authRouts");
const todoRoutes = require("./routes/todoRoutes");
const analyticsRoutes = require("./routes/analyticsRouts");

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || 5000);
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS);
const defaultDevOrigins = "http://localhost:5500,http://127.0.0.1:5500";
const allowedOrigins = (process.env.CORS_ORIGINS || (isProduction ? "" : defaultDevOrigins))
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
}

if (process.env.TRUST_PROXY_HOPS &&
    (!Number.isInteger(trustProxyHops) || trustProxyHops < 1)) {
    throw new Error("TRUST_PROXY_HOPS must be a positive integer");
}

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be configured");
}

if (isProduction && process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production");
}

if (isProduction && allowedOrigins.length === 0) {
    throw new Error("CORS_ORIGINS must contain at least one production origin");
}

if (allowedOrigins.some((origin) => {
    try {
        const parsed = new URL(origin);
        return !["http:", "https:"].includes(parsed.protocol) || parsed.origin !== origin;
    } catch {
        return true;
    }
})) {
    throw new Error("CORS_ORIGINS must contain exact HTTP or HTTPS origins without paths");
}

if (!["strict", "lax", "none"].includes((process.env.COOKIE_SAME_SITE || "lax").toLowerCase())) {
    throw new Error("COOKIE_SAME_SITE must be strict, lax, or none");
}

app.disable("x-powered-by");
if (Number.isInteger(trustProxyHops) && trustProxyHops > 0) {
    app.set("trust proxy", trustProxyHops);
}
app.use(helmet());
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        const error = new Error("Origin is not allowed by CORS");
        error.status = 403;
        return callback(error);
    },
    credentials: true
}));
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());
app.use((req, res, next) => {
    const isStateChanging = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method);
    const origin = req.get("origin");
    if (isStateChanging && req.cookies.todo_token &&
        (!origin || !allowedOrigins.includes(origin))) {
        return res.status(403).json({ message: "Request origin is not allowed" });
    }
    next();
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many authentication attempts. Try again later." }
});

app.get("/", (req, res) => {
    res.send("Todo API is running!");
});

app.get("/healthz", (req, res) => {
    res.status(200).json({ status: "ok" });
});

app.get("/readyz", async (req, res, next) => {
    try {
        await db.promise().query("SELECT 1");
        res.status(200).json({ status: "ready" });
    } catch (error) {
        next(error);
    }
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/todos", todoRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    console.error("Unhandled request error:", error);
    const status = [400, 403, 413].includes(error.status) ? error.status : 500;
    res.status(status).json({
        message: status === 400 ? "Invalid request" :
            status === 413 ? "Request body is too large" :
            status === 403 ? "Origin is not allowed" : "Server error"
    });
});

const server = app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});

const shutdown = () => {
    server.close(() => {
        db.end().then(() => process.exit(0)).catch((error) => {
            console.error("Database shutdown failed:", error);
            process.exit(1);
        });
    });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);