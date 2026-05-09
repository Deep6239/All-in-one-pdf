const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const pdfController = require("../controllers/pdfController");

// Upload files (max 10 files at once)
router.post("/upload", upload.array("files", 10), pdfController.uploadFiles);

// Process files with a specific operation
router.post("/process", pdfController.processFiles);

// Check job status
router.get("/job/:jobId", pdfController.getJobStatus);

// Download processed file
router.get("/download/:fileId", pdfController.downloadFile);

// Get page count of a PDF
router.get("/pagecount/:fileId", pdfController.getPageCount);

// Get page thumbnail
router.get("/thumbnail/:fileId/:page", pdfController.getPageThumbnail);

// Delete a file
router.delete("/file/:fileId", pdfController.deleteFile);

module.exports = router;
