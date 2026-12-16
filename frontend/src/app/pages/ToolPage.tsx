import { useState, useEffect, useRef, DragEvent } from "react";
import { useParams, useNavigate } from "react-router";
import {
  FilePlus,
  Combine,
  Scissors,
  Archive,
  RefreshCw,
  Lock,
  Unlock,
  Move,
  RotateCw,
  Droplet,
  Download,
  Share2,
  CheckCircle,
  ArrowLeft,
  AlertCircle,
  RotateCcw,
  Image,
  Bold,
  Italic,
  Underline,
  GripVertical,
  Type,
  Palette,
} from "lucide-react";
import FileUploader from "../components/ui/FileUploader";
import Button from "../components/ui/button";
import Card from "../components/ui/card";
import ProgressBar from "../components/ui/ProgressBar";
import Modal from "../components/ui/Modal";
import {
  uploadFiles,
  processFiles,
  pollJobStatus,
  downloadFile,
  getDownloadUrl,
  getPageCount as apiGetPageCount,
  getPageThumbnailUrl,
  JobResult,
} from "../services/api";

const toolConfig: Record<
  string,
  {
    icon: any;
    title: string;
    description: string;
    color: string;
    acceptMultiple: boolean;
    operation: string;
    needsOptions?: boolean;
  }
> = {
  create: {
    icon: FilePlus,
    title: "Create PDF",
    description: "Create a new PDF document with rich text formatting",
    color: "from-blue-500 to-cyan-500",
    acceptMultiple: false,
    operation: "create",
    needsOptions: true,
  },
  "image-to-pdf": {
    icon: Image,
    title: "Image to PDF",
    description: "Convert images to PDF — drag to reorder",
    color: "from-green-500 to-teal-500",
    acceptMultiple: true,
    operation: "image-to-pdf",
    needsOptions: true,
  },
  merge: {
    icon: Combine,
    title: "Merge PDF",
    description: "Combine multiple PDFs into one",
    color: "from-purple-500 to-pink-500",
    acceptMultiple: true,
    operation: "merge",
  },
  split: {
    icon: Scissors,
    title: "Split PDF",
    description: "Extract specific pages from your PDF",
    color: "from-green-500 to-emerald-500",
    acceptMultiple: false,
    operation: "split",
    needsOptions: true,
  },
  compress: {
    icon: Archive,
    title: "Compress PDF",
    description: "Reduce your PDF file size",
    color: "from-orange-500 to-red-500",
    acceptMultiple: false,
    operation: "compress",
    needsOptions: true,
  },
  convert: {
    icon: RefreshCw,
    title: "Convert PDF",
    description: "Convert PDF to Word or JPG",
    color: "from-indigo-500 to-blue-500",
    acceptMultiple: false,
    operation: "convert",
    needsOptions: true,
  },
  lock: {
    icon: Lock,
    title: "Lock PDF",
    description: "Add password protection to your PDF",
    color: "from-red-500 to-pink-500",
    acceptMultiple: false,
    operation: "lock",
    needsOptions: true,
  },
  unlock: {
    icon: Unlock,
    title: "Unlock PDF",
    description: "Remove password from your PDF",
    color: "from-yellow-500 to-orange-500",
    acceptMultiple: false,
    operation: "unlock",
    needsOptions: true,
  },
  rearrange: {
    icon: Move,
    title: "Rearrange Pages",
    description: "Drag and drop to reorder pages in your PDF",
    color: "from-teal-500 to-cyan-500",
    acceptMultiple: false,
    operation: "rearrange",
    needsOptions: true,
  },
  rotate: {
    icon: RotateCw,
    title: "Rotate PDF",
    description: "Rotate pages in your PDF document",
    color: "from-violet-500 to-purple-500",
    acceptMultiple: false,
    operation: "rotate",
    needsOptions: true,
  },
  watermark: {
    icon: Droplet,
    title: "Add Watermark",
    description: "Add text or image watermark to your PDF",
    color: "from-cyan-500 to-blue-500",
    acceptMultiple: false,
    operation: "watermark",
    needsOptions: true,
  },
};

type ProcessingStage = "upload" | "options" | "processing" | "complete" | "error";

export default function ToolPage() {
  const { toolName } = useParams();
  const navigate = useNavigate();
  const [stage, setStage] = useState<ProcessingStage>("upload");
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("Uploading...");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [jobResult, setJobResult] = useState<JobResult | null>(null);
  const abortRef = useRef(false);

  // Options state
  const [password, setPassword] = useState("");
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [rotateAngle, setRotateAngle] = useState(90);
  const [splitPages, setSplitPages] = useState("");
  const [createTitle, setCreateTitle] = useState("");
  const [createContent, setCreateContent] = useState("");
  const [convertFormat, setConvertFormat] = useState("docx");
  const [textSize, setTextSize] = useState(12);
  const [textColor, setTextColor] = useState("#333333");
  const [compressionLevel, setCompressionLevel] = useState("medium");

  // Rearrange state
  const [rearrangeType, setRearrangeType] = useState("reverse");
  const [customOrder, setCustomOrder] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [uploadedFileIds, setUploadedFileIds] = useState<string[]>([]);

  // Drag state
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Thumbnail loading state
  const [loadedThumbs, setLoadedThumbs] = useState<Set<number>>(new Set());

  // Textarea ref for formatting
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const config = toolName && toolConfig[toolName];

  // Redirect if invalid tool
  useEffect(() => {
    if (!config) {
      navigate("/dashboard");
    }
  }, [config, navigate]);

  // Reset all state when switching between tools
  useEffect(() => {
    setStage("upload");
    setProgress(0);
    setProgressLabel("Uploading...");
    setSelectedFiles([]);
    setShowShareModal(false);
    setErrorMessage("");
    setJobResult(null);
    setPassword("");
    setWatermarkText("CONFIDENTIAL");
    setRotateAngle(90);
    setSplitPages("");
    setCreateTitle("");
    setCreateContent("");
    setConvertFormat("docx");
    setTextSize(12);
    setTextColor("#333333");
    setCompressionLevel("medium");
    setRearrangeType("reverse");
    setCustomOrder("");
    setPageCount(0);
    setPageOrder([]);
    setUploadedFileIds([]);
    setDragIndex(null);
    setDragOverIndex(null);
    setLoadedThumbs(new Set());
    abortRef.current = true;
    setTimeout(() => {
      abortRef.current = false;
    }, 100);
  }, [toolName]);

  if (!config) return null;

  const Icon = config.icon;

  const getAcceptType = () => {
    switch (config.operation) {
      case "image-to-pdf":
        return ".jpg,.jpeg,.png,.gif,.bmp,.tiff,.webp";
      default:
        return ".pdf";
    }
  };

  const getUploaderText = () => {
    switch (config.operation) {
      case "image-to-pdf":
        return "Drag & drop your image files here";
      default:
        return "Drag & drop your PDF files here";
    }
  };

  const handleFilesSelected = (files: File[]) => {
    setSelectedFiles(files);
  };

  // ===== Formatting Helpers =====

  const insertFormat = (marker: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = createContent;

    if (start === end) {
      // No selection — insert markers with cursor between
      const newText =
        text.slice(0, start) + marker + marker + text.slice(end);
      setCreateContent(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + marker.length, start + marker.length);
      }, 0);
    } else {
      // Wrap selected text
      const selected = text.slice(start, end);
      const newText =
        text.slice(0, start) + marker + selected + marker + text.slice(end);
      setCreateContent(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(
          start + marker.length,
          end + marker.length
        );
      }, 0);
    }
  };

  // ===== Drag & Drop for Image reordering and Page reordering =====

  const handleDragStart = (e: DragEvent<HTMLDivElement>, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index.toString());
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleImageDrop = (e: DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    const fromIndex = dragIndex;
    if (fromIndex === null || fromIndex === dropIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newFiles = [...selectedFiles];
    const [moved] = newFiles.splice(fromIndex, 1);
    newFiles.splice(dropIndex, 0, moved);
    setSelectedFiles(newFiles);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handlePageDrop = (e: DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    const fromIndex = dragIndex;
    if (fromIndex === null || fromIndex === dropIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newOrder = [...pageOrder];
    const [moved] = newOrder.splice(fromIndex, 1);
    newOrder.splice(dropIndex, 0, moved);
    setPageOrder(newOrder);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  // ===== Options =====

  const getOptions = (): Record<string, any> => {
    switch (config.operation) {
      case "lock":
        return { password: password || "" };
      case "unlock":
        return { password };
      case "watermark":
        return {
          text: watermarkText || "WATERMARK",
          opacity: 0.3,
          fontSize: 50,
        };
      case "rotate":
        return { angle: rotateAngle };
      case "split":
        return splitPages
          ? {
              pages: splitPages
                .split(",")
                .map((p) => parseInt(p.trim()) - 1)
                .filter((n) => !isNaN(n)),
            }
          : {};
      case "create":
        return {
          title: createTitle || "New Document",
          content: createContent || "Empty document",
          textSize,
          textColor,
        };
      case "image-to-pdf":
        return {};
      case "rearrange":
        if (rearrangeType === "drag" && pageOrder.length > 0) {
          return { type: "custom", order: pageOrder };
        }
        if (rearrangeType === "custom" && customOrder) {
          return {
            type: "custom",
            order: customOrder
              .split(",")
              .map((s) => parseInt(s.trim()))
              .filter((n) => !isNaN(n)),
          };
        }
        return { type: rearrangeType };
      case "convert":
        return { format: convertFormat };
      case "compress":
        return { level: compressionLevel };
      default:
        return {};
    }
  };

  const handleProcess = async () => {
    abortRef.current = false;
    setStage("processing");
    setProgress(0);
    setProgressLabel("Uploading files...");
    setErrorMessage("");

    try {
      let fileIds: string[] = [];

      if (config.operation !== "create") {
        // For rearrange with drag mode, files may already be uploaded
        if (uploadedFileIds.length > 0) {
          fileIds = uploadedFileIds;
        } else {
          const uploaded = await uploadFiles(selectedFiles, (percent) => {
            if (abortRef.current) return;
            setProgress(Math.min(percent, 45));
          });
          fileIds = uploaded.map((f) => f.id);
        }
      }

      if (abortRef.current) return;

      setProgress(50);
      setProgressLabel("Processing...");

      const options = getOptions();
      const { jobId } = await processFiles(config.operation, fileIds, options);

      if (abortRef.current) return;

      setProgress(60);
      const result = await pollJobStatus(
        jobId,
        (job) => {
          if (abortRef.current) return;
          if (job.status === "processing") {
            setProgress((prev) => Math.min(prev + 5, 90));
          }
        },
        500,
        120
      );

      if (abortRef.current) return;

      if (result.status === "completed") {
        setProgress(100);
        setJobResult(result);
        setStage("complete");
      } else {
        setErrorMessage(result.error || "Processing failed");
        setStage("error");
      }
    } catch (err: any) {
      if (abortRef.current) return;
      setErrorMessage(err.message || "An unexpected error occurred");
      setStage("error");
    }
  };

  const handleDownload = async () => {
    if (jobResult?.outputFile) {
      try {
        await downloadFile(
          jobResult.outputFile.id,
          jobResult.outputFile.originalName
        );
      } catch {
        setErrorMessage("Download failed. The file may have expired.");
      }
    }
  };

  const handleReset = () => {
    setStage("upload");
    setProgress(0);
    setSelectedFiles([]);
    setJobResult(null);
    setErrorMessage("");
    setUploadedFileIds([]);
    setPageCount(0);
    setPageOrder([]);
  };

  const handleStartProcess = async () => {
    // For rearrange with drag mode, upload file first to get page count
    if (
      config.operation === "rearrange" &&
      config.needsOptions
    ) {
      // Upload file first to get page count for drag mode
      try {
        setStage("processing");
        setProgress(0);
        setProgressLabel("Uploading file...");

        const uploaded = await uploadFiles(selectedFiles, (percent) => {
          setProgress(Math.min(percent, 80));
        });
        const fileIds = uploaded.map((f) => f.id);
        setUploadedFileIds(fileIds);

        setProgressLabel("Analyzing PDF...");
        setProgress(90);

        const count = await apiGetPageCount(fileIds[0]);
        setPageCount(count);
        setPageOrder(Array.from({ length: count }, (_, i) => i));
        setProgress(100);
        setStage("options");
      } catch (err: any) {
        setErrorMessage(err.message || "Failed to load PDF info");
        setStage("error");
      }
      return;
    }

    if (config.needsOptions && config.operation !== "create") {
      setStage("options");
    } else {
      handleProcess();
    }
  };

  // ===== Options Form Rendering =====

  const renderOptionsForm = () => {
    switch (config.operation) {
      case "lock":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Set Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password for the PDF"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                This password will be required to open the PDF.
              </p>
            </div>
          </div>
        );

      case "unlock":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter current PDF password"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        );

      case "watermark":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Watermark Text
              </label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="e.g., CONFIDENTIAL, DRAFT"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        );

      case "rotate":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rotation Angle
              </label>
              <div className="flex gap-3">
                {[90, 180, 270].map((angle) => (
                  <button
                    key={angle}
                    onClick={() => setRotateAngle(angle)}
                    className={`flex-1 px-4 py-3 rounded-lg border-2 font-medium transition-all ${
                      rotateAngle === angle
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-300 text-gray-600 hover:border-gray-400"
                    }`}
                  >
                    {angle}°
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case "split":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Pages to Extract
              </label>
              <input
                type="text"
                value={splitPages}
                onChange={(e) => setSplitPages(e.target.value)}
                placeholder="e.g., 1, 3, 5 (leave empty for all pages)"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Comma-separated page numbers. Leave empty to extract all pages.
              </p>
            </div>
          </div>
        );

      case "convert":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Convert To
              </label>
              <div className="grid grid-cols-2 gap-3">
                {["docx", "jpg"].map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setConvertFormat(fmt)}
                    className={`px-4 py-3 rounded-lg border-2 font-medium uppercase transition-all ${
                      convertFormat === fmt
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-300 text-gray-600 hover:border-gray-400"
                    }`}
                  >
                    {fmt === "docx" ? "Word (.docx)" : "Image (.jpg)"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case "compress":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Compression Level
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: "low", label: "Maximum", desc: "Smallest size" },
                  { value: "medium", label: "Balanced", desc: "Good quality" },
                  { value: "high", label: "Minimal", desc: "Best quality" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setCompressionLevel(opt.value)}
                    className={`px-4 py-3 rounded-lg border-2 font-medium transition-all text-center ${
                      compressionLevel === opt.value
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-300 text-gray-600 hover:border-gray-400"
                    }`}
                  >
                    <div className="font-semibold">{opt.label}</div>
                    <div className="text-xs mt-1 opacity-75">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case "rearrange":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rearrange Mode
              </label>
              <div className="flex gap-3">
                {[
                  { value: "reverse", label: "Reverse Order" },
                  { value: "drag", label: "Drag to Reorder" },
                  { value: "custom", label: "Custom Order" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setRearrangeType(opt.value)}
                    className={`flex-1 px-4 py-3 rounded-lg border-2 font-medium transition-all ${
                      rearrangeType === opt.value
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-300 text-gray-600 hover:border-gray-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {rearrangeType === "drag" && pageCount > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Drag pages to reorder ({pageCount} pages)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                  {pageOrder.map((pageNum, index) => (
                    <div
                      key={`page-${pageNum}-${index}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handlePageDrop(e, index)}
                      className={`group relative rounded-xl overflow-hidden cursor-grab active:cursor-grabbing transition-all duration-200 ${
                        dragIndex === index
                          ? "opacity-50 scale-95"
                          : dragOverIndex === index
                          ? "ring-2 ring-blue-500 ring-offset-2 scale-105 shadow-lg"
                          : "shadow-md hover:shadow-lg hover:scale-[1.03]"
                      }`}
                      style={{ aspectRatio: "3 / 4" }}
                    >
                      {/* Thumbnail Image */}
                      <div className="absolute inset-0 bg-gray-100">
                        {/* Loading skeleton */}
                        {!loadedThumbs.has(pageNum) && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                            <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                            <span className="text-xs text-gray-400">Loading...</span>
                          </div>
                        )}
                        <img
                          src={getPageThumbnailUrl(uploadedFileIds[0], pageNum, 250)}
                          alt={`Page ${pageNum + 1}`}
                          className={`w-full h-full object-cover transition-opacity duration-300 ${
                            loadedThumbs.has(pageNum) ? "opacity-100" : "opacity-0"
                          }`}
                          onLoad={() => {
                            setLoadedThumbs((prev) => {
                              const next = new Set(prev);
                              next.add(pageNum);
                              return next;
                            });
                          }}
                          draggable={false}
                        />
                      </div>

                      {/* Page number badge */}
                      <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-sm text-white text-xs font-bold px-2 py-1 rounded-md shadow">
                        {pageNum + 1}
                      </div>

                      {/* Drag handle */}
                      <div className="absolute top-2 right-2 bg-white/80 backdrop-blur-sm rounded-md p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow">
                        <GripVertical className="w-4 h-4 text-gray-600" />
                      </div>

                      {/* Bottom label bar */}
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-2 py-2">
                        <span className="text-white text-xs font-medium">
                          Page {pageNum + 1}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rearrangeType === "custom" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Custom Order (0-based indices)
                </label>
                <input
                  type="text"
                  value={customOrder}
                  onChange={(e) => setCustomOrder(e.target.value)}
                  placeholder="e.g., 2,0,1,3"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter page indices in desired order, separated by commas.
                </p>
              </div>
            )}
          </div>
        );

      case "image-to-pdf":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Drag images to reorder ({selectedFiles.length} images)
              </label>
              <div className="space-y-2">
                {selectedFiles.map((file, index) => (
                  <div
                    key={`img-${index}-${file.name}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleImageDrop(e, index)}
                    className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-grab active:cursor-grabbing transition-all ${
                      dragOverIndex === index
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 bg-gray-50 hover:border-gray-300"
                    }`}
                  >
                    <GripVertical className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    <div className="w-12 h-12 rounded overflow-hidden bg-gray-200 flex-shrink-0">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <span className="text-sm font-bold text-gray-400 flex-shrink-0">
                      #{index + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pt-20 px-6 pb-12">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div
              className={`w-16 h-16 bg-gradient-to-br ${config.color} rounded-xl flex items-center justify-center`}
            >
              <Icon className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {config.title}
              </h1>
              <p className="text-gray-600">{config.description}</p>
            </div>
          </div>
        </div>

        {/* UPLOAD STAGE */}
        {stage === "upload" && (
          <Card>
            {config.operation === "create" ? (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Document Title
                  </label>
                  <input
                    type="text"
                    value={createTitle}
                    onChange={(e) => setCreateTitle(e.target.value)}
                    placeholder="Enter document title"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Rich Text Toolbar */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Content
                  </label>
                  <div className="border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
                    {/* Toolbar */}
                    <div className="flex items-center gap-1 px-3 py-2 bg-gray-50 border-b border-gray-200 flex-wrap">
                      <button
                        type="button"
                        onClick={() => insertFormat("**")}
                        title="Bold — wrap text in **"
                        className="p-2 rounded hover:bg-gray-200 transition-colors"
                      >
                        <Bold className="w-4 h-4 text-gray-700" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormat("*")}
                        title="Italic — wrap text in *"
                        className="p-2 rounded hover:bg-gray-200 transition-colors"
                      >
                        <Italic className="w-4 h-4 text-gray-700" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormat("__")}
                        title="Underline — wrap text in __"
                        className="p-2 rounded hover:bg-gray-200 transition-colors"
                      >
                        <Underline className="w-4 h-4 text-gray-700" />
                      </button>

                      <div className="w-px h-6 bg-gray-300 mx-2" />

                      <div className="flex items-center gap-2">
                        <Type className="w-4 h-4 text-gray-500" />
                        <select
                          value={textSize}
                          onChange={(e) =>
                            setTextSize(Number(e.target.value))
                          }
                          className="text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500"
                        >
                          <option value={8}>8pt</option>
                          <option value={10}>10pt</option>
                          <option value={12}>12pt</option>
                          <option value={14}>14pt</option>
                          <option value={16}>16pt</option>
                          <option value={18}>18pt</option>
                          <option value={20}>20pt</option>
                          <option value={24}>24pt</option>
                        </select>
                      </div>

                      <div className="w-px h-6 bg-gray-300 mx-2" />

                      <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-gray-500" />
                        <input
                          type="color"
                          value={textColor}
                          onChange={(e) => setTextColor(e.target.value)}
                          className="w-8 h-8 rounded border border-gray-300 cursor-pointer p-0.5"
                          title="Text color"
                        />
                      </div>
                    </div>

                    {/* Textarea */}
                    <textarea
                      ref={textareaRef}
                      value={createContent}
                      onChange={(e) => setCreateContent(e.target.value)}
                      placeholder="Enter your document content...&#10;&#10;Use the toolbar buttons or type:&#10;**bold text** for bold&#10;*italic text* for italic&#10;__underlined text__ for underline"
                      rows={10}
                      className="w-full px-4 py-3 resize-none focus:outline-none"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    💡 Select text and click <strong>B</strong>,{" "}
                    <em>I</em>, or <u>U</u> to format. You can also type{" "}
                    <code className="bg-gray-100 px-1 rounded">**bold**</code>,{" "}
                    <code className="bg-gray-100 px-1 rounded">*italic*</code>,{" "}
                    <code className="bg-gray-100 px-1 rounded">
                      __underline__
                    </code>
                  </p>
                </div>

                <div className="flex justify-center">
                  <Button onClick={handleProcess} size="lg">
                    Create PDF
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <FileUploader
                  onFilesSelected={handleFilesSelected}
                  multiple={config.acceptMultiple}
                  files={selectedFiles}
                  accept={getAcceptType()}
                  uploadText={getUploaderText()}
                />
                {selectedFiles.length > 0 && (
                  <div className="mt-6 flex justify-center">
                    <Button onClick={handleStartProcess} size="lg">
                      Process {selectedFiles.length}{" "}
                      {selectedFiles.length === 1 ? "File" : "Files"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        )}

        {/* OPTIONS STAGE */}
        {stage === "options" && (
          <Card>
            <div className="space-y-6 py-4">
              <h2 className="text-xl font-bold text-gray-900">
                Configure Options
              </h2>
              {renderOptionsForm()}
              <div className="flex gap-4 justify-center pt-4">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStage("upload");
                    setUploadedFileIds([]);
                    setPageCount(0);
                    setPageOrder([]);
                  }}
                >
                  Back
                </Button>
                <Button onClick={handleProcess} size="lg">
                  Start Processing
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* PROCESSING STAGE */}
        {stage === "processing" && (
          <Card>
            <div className="flex flex-col items-center gap-6 py-12">
              <div
                className={`w-20 h-20 bg-gradient-to-br ${config.color} rounded-full flex items-center justify-center animate-pulse`}
              >
                <Icon className="w-10 h-10 text-white" />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Processing Your PDF
                </h2>
                <p className="text-gray-600">
                  This may take a few moments...
                </p>
              </div>
              <div className="w-full max-w-md">
                <ProgressBar progress={progress} label={progressLabel} />
              </div>
            </div>
          </Card>
        )}

        {/* ERROR STAGE */}
        {stage === "error" && (
          <Card>
            <div className="flex flex-col items-center gap-6 py-8">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-12 h-12 text-red-600" />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Processing Failed
                </h2>
                <p className="text-red-600 whitespace-pre-line">
                  {errorMessage}
                </p>
              </div>
              <Button variant="secondary" onClick={handleReset}>
                <RotateCcw className="w-5 h-5" />
                Try Again
              </Button>
            </div>
          </Card>
        )}

        {/* COMPLETE STAGE */}
        {stage === "complete" && (
          <div className="space-y-6">
            <Card>
              <div className="flex flex-col items-center gap-6 py-8">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Processing Complete!
                  </h2>
                  <p className="text-gray-600">
                    Your file is ready to download
                  </p>
                  {jobResult?.outputFile && (
                    <p className="text-sm text-gray-500 mt-1">
                      Output: {jobResult.outputFile.originalName} (
                      {(jobResult.outputFile.size / 1024).toFixed(1)} KB)
                    </p>
                  )}
                  {jobResult?.meta?.reduction !== undefined && (
                    <p className="text-sm text-green-600 mt-1 font-medium">
                      Size reduced by {jobResult.meta.reduction}%
                    </p>
                  )}
                </div>
                <div className="flex gap-4">
                  <Button size="lg" onClick={handleDownload}>
                    <Download className="w-5 h-5" />
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => setShowShareModal(true)}
                  >
                    <Share2 className="w-5 h-5" />
                    Share
                  </Button>
                </div>
              </div>
            </Card>

            <div className="flex justify-center">
              <Button variant="secondary" onClick={handleReset}>
                Process Another File
              </Button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Share Your PDF"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Share Link
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={
                  jobResult?.outputFile
                    ? new URL(getDownloadUrl(jobResult.outputFile.id), window.location.origin).toString()
                    : ""
                }
                readOnly
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
              />
              <Button
                variant="primary"
                onClick={() => {
                  if (jobResult?.outputFile) {
                    navigator.clipboard.writeText(
                      new URL(getDownloadUrl(jobResult.outputFile.id), window.location.origin).toString()
                    );
                  }
                }}
              >
                Copy
              </Button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              placeholder="Enter email address"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <Button variant="primary" className="w-full">
            Send Email
          </Button>
        </div>
      </Modal>
    </div>
  );
}
