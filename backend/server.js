require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const connectDB = require("./config/db");
const pdfRoutes = require("./routes/pdf");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure uploads directory exists
const uploadDir = process.env.UPLOAD_DIR || "./uploads";
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Middleware
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
    })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (for serving uploaded files if needed)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/api/pdf", pdfRoutes);

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "PDF Tool API is running",
        timestamp: new Date().toISOString(),
    });
});

// Error Handler
app.use(errorHandler);

// Connect to MongoDB and start server
connectDB().then(() => {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on port ${PORT}`);
        console.log(`API: http://localhost:${PORT}/api`);
        console.log(`Health: http://localhost:${PORT}/api/health`);
    });
});
