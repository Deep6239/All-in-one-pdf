const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({
    originalName: {
        type: String,
        required: true,
    },
    filename: {
        type: String,
        required: true,
        unique: true,
    },
    path: {
        type: String,
        required: true,
    },
    size: {
        type: Number,
        required: true,
    },
    mimetype: {
        type: String,
        default: "application/pdf",
    },
    uploadedAt: {
        type: Date,
        default: Date.now,
    },
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + 60 * 60 * 1000), // 1 hour
        index: { expires: 0 },
    },
});

module.exports = mongoose.model("File", fileSchema);
