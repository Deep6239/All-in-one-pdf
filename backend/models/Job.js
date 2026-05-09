const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema({
    operation: {
        type: String,
        required: true,
        enum: [
            "merge",
            "split",
            "compress",
            "rotate",
            "lock",
            "unlock",
            "watermark",
            "rearrange",
            "create",
            "image-to-pdf",
            "convert",
        ],
    },
    status: {
        type: String,
        enum: ["pending", "processing", "completed", "failed"],
        default: "pending",
    },
    inputFiles: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "File",
        },
    ],
    outputFile: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "File",
        default: null,
    },
    options: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
    },
    error: {
        type: String,
        default: null,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    completedAt: {
        type: Date,
        default: null,
    },
});

module.exports = mongoose.model("Job", jobSchema);
