const errorHandler = (err, req, res, next) => {
    console.error("Error:", err.message);

    // Multer errors
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
            success: false,
            error: "File size exceeds the 50MB limit",
        });
    }

    if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
            success: false,
            error: "Too many files uploaded",
        });
    }

    if (err.message && err.message.includes("Only PDF")) {
        return res.status(400).json({
            success: false,
            error: err.message,
        });
    }

    // Mongoose validation errors
    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({
            success: false,
            error: messages.join(", "),
        });
    }

    // Default
    res.status(err.status || 500).json({
        success: false,
        error: err.message || "Internal Server Error",
    });
};

module.exports = errorHandler;
