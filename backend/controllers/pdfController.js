const File = require("../models/File");
const Job = require("../models/Job");
const pdfService = require("../services/pdfService");
const fs = require("fs");
const path = require("path");

/**
 * Upload files
 * POST /api/pdf/upload
 */
exports.uploadFiles = async (req, res, next) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                error: "No files uploaded",
            });
        }

        const fileRecords = [];

        for (const file of req.files) {
            const fileRecord = await File.create({
                originalName: file.originalname,
                filename: file.filename,
                path: file.path,
                size: file.size,
                mimetype: file.mimetype,
            });
            fileRecords.push(fileRecord);
        }

        res.status(201).json({
            success: true,
            files: fileRecords.map((f) => ({
                id: f._id,
                originalName: f.originalName,
                size: f.size,
            })),
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Process files with a specific operation
 * POST /api/pdf/process
 * Body: { operation, fileIds: [...], options: {} }
 */
exports.processFiles = async (req, res, next) => {
    try {
        const { operation, fileIds, options = {} } = req.body;

        if (!operation) {
            return res.status(400).json({
                success: false,
                error: "Operation is required",
            });
        }

        // For create operation, no files needed
        if (operation !== "create" && (!fileIds || fileIds.length === 0)) {
            return res.status(400).json({
                success: false,
                error: "At least one file is required",
            });
        }

        // Look up input files (skip for create)
        let inputFiles = [];
        if (operation !== "create") {
            inputFiles = await File.find({ _id: { $in: fileIds } });
            if (inputFiles.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: "Input files not found",
                });
            }
        }

        // Create job record
        const job = await Job.create({
            operation,
            inputFiles: inputFiles.map((f) => f._id),
            options,
            status: "processing",
        });

        // Process asynchronously
        processJob(job, inputFiles, operation, options).catch((err) => {
            console.error(`Job ${job._id} failed:`, err.message);
        });

        res.status(202).json({
            success: true,
            jobId: job._id,
            status: "processing",
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Internal: Execute a processing job
 */
async function processJob(job, inputFiles, operation, options) {
    try {
        let result;
        const inputPaths = inputFiles.map((f) => f.path);

        switch (operation) {
            case "merge":
                if (inputPaths.length < 2) {
                    throw new Error("At least 2 files are required for merge");
                }
                result = await pdfService.mergePDFs(inputPaths);
                break;

            case "split":
                result = await pdfService.splitPDF(inputPaths[0], options);
                break;

            case "compress":
                result = await pdfService.compressPDF(inputPaths[0]);
                break;

            case "rotate":
                result = await pdfService.rotatePDF(inputPaths[0], options);
                break;

            case "lock":
                result = await pdfService.lockPDF(inputPaths[0], options);
                break;

            case "unlock":
                result = await pdfService.unlockPDF(inputPaths[0], options);
                break;

            case "watermark":
                result = await pdfService.watermarkPDF(inputPaths[0], options);
                break;

            case "rearrange":
                result = await pdfService.rearrangePDF(inputPaths[0], options);
                break;

            case "create":
                result = await pdfService.createPDF(options);
                break;

            case "image-to-pdf":
                result = await pdfService.imageToPDF(inputPaths, options);
                break;

            case "convert":
                result = await pdfService.convertPDF(inputPaths[0], options);
                break;

            default:
                throw new Error(`Unknown operation: ${operation}`);
        }

        // Save output file record
        const outputFile = await File.create({
            originalName: result.originalName,
            filename: result.filename,
            path: result.path,
            size: result.size,
            mimetype: result.mimetype,
        });

        // Update job
        job.status = "completed";
        job.outputFile = outputFile._id;
        job.completedAt = new Date();

        // Store any extra metadata (e.g. compression reduction)
        if (result.meta) {
            job.options = { ...job.options, resultMeta: result.meta };
        }

        await job.save();
    } catch (error) {
        job.status = "failed";
        job.error = error.message;
        job.completedAt = new Date();
        await job.save();
    }
}

/**
 * Check job status
 * GET /api/pdf/job/:jobId
 */
exports.getJobStatus = async (req, res, next) => {
    try {
        const job = await Job.findById(req.params.jobId)
            .populate("inputFiles", "originalName size")
            .populate("outputFile", "originalName size filename");

        if (!job) {
            return res.status(404).json({
                success: false,
                error: "Job not found",
            });
        }

        const response = {
            success: true,
            job: {
                id: job._id,
                operation: job.operation,
                status: job.status,
                createdAt: job.createdAt,
                completedAt: job.completedAt,
                error: job.error,
                inputFiles: job.inputFiles,
            },
        };

        if (job.status === "completed" && job.outputFile) {
            response.job.outputFile = {
                id: job.outputFile._id,
                originalName: job.outputFile.originalName,
                size: job.outputFile.size,
            };

            // Include extra meta if available
            if (job.options && job.options.resultMeta) {
                response.job.meta = job.options.resultMeta;
            }
        }

        res.json(response);
    } catch (error) {
        next(error);
    }
};

/**
 * Download a processed file
 * GET /api/pdf/download/:fileId
 */
exports.downloadFile = async (req, res, next) => {
    try {
        const file = await File.findById(req.params.fileId);

        if (!file) {
            return res.status(404).json({
                success: false,
                error: "File not found",
            });
        }

        const absolutePath = path.resolve(file.path);

        if (!fs.existsSync(absolutePath)) {
            return res.status(404).json({
                success: false,
                error: "File no longer exists on server",
            });
        }

        res.download(absolutePath, file.originalName);
    } catch (error) {
        next(error);
    }
};

/**
 * Get page count of a PDF
 * GET /api/pdf/pagecount/:fileId
 */
exports.getPageCount = async (req, res, next) => {
    try {
        const file = await File.findById(req.params.fileId);

        if (!file) {
            return res.status(404).json({
                success: false,
                error: "File not found",
            });
        }

        const pageCount = await pdfService.getPageCount(file.path);

        res.json({
            success: true,
            pageCount,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get a thumbnail image of a specific PDF page
 * GET /api/pdf/thumbnail/:fileId/:page
 */
exports.getPageThumbnail = async (req, res, next) => {
    try {
        const file = await File.findById(req.params.fileId);

        if (!file) {
            return res.status(404).json({
                success: false,
                error: "File not found",
            });
        }

        const absolutePath = path.resolve(file.path);
        if (!fs.existsSync(absolutePath)) {
            return res.status(404).json({
                success: false,
                error: "File no longer exists on server",
            });
        }

        const pageIndex = parseInt(req.params.page, 10);
        if (isNaN(pageIndex) || pageIndex < 0) {
            return res.status(400).json({
                success: false,
                error: "Invalid page index",
            });
        }

        const width = parseInt(req.query.width, 10) || 200;
        const imageBuffer = await pdfService.renderPageThumbnail(absolutePath, pageIndex, width);

        res.set({
            "Content-Type": "image/jpeg",
            "Content-Length": imageBuffer.length,
            "Cache-Control": "public, max-age=3600",
        });
        res.send(imageBuffer);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete a file
 * DELETE /api/pdf/file/:fileId
 */
exports.deleteFile = async (req, res, next) => {
    try {
        const file = await File.findById(req.params.fileId);

        if (!file) {
            return res.status(404).json({
                success: false,
                error: "File not found",
            });
        }

        // Delete from disk
        const absolutePath = path.resolve(file.path);
        if (fs.existsSync(absolutePath)) {
            fs.unlinkSync(absolutePath);
        }

        // Delete from database
        await File.findByIdAndDelete(req.params.fileId);

        res.json({
            success: true,
            message: "File deleted successfully",
        });
    } catch (error) {
        next(error);
    }
};
