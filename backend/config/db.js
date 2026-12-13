
const mysql = require("mysql2");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const requiredConfig = ["DB_HOST", "DB_USER", "DB_NAME"];
const missingConfig = requiredConfig.filter((key) => !process.env[key]);

if (missingConfig.length > 0) {
    throw new Error(
        `Missing database configuration: ${missingConfig.join(", ")}`
    );
}

let ca;

if (process.env.DB_CA_CERT) {
    // Production: certificate supplied through environment variable
    ca = process.env.DB_CA_CERT;
} else {
    // Local development: read certificate from file
    const caPath = path.join(__dirname, "../certs/ca.pem");
    ca = fs.readFileSync(caPath, "utf8");
}

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT) || 3306,
    ssl: {
        ca
    },
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
    queueLimit: 0
});

module.exports = db;
