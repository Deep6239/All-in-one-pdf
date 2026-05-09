<div align="center">

# 📄 PDF Master

### All-in-One PDF Toolkit — Built with the MERN Stack

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A professional-grade, full-stack web application for performing 11+ PDF operations — merge, split, compress, convert, lock/unlock, watermark, rearrange, rotate, create, and more.

[Getting Started](#-getting-started) · [Features](#-features) · [Architecture](#-architecture) · [API Reference](#-api-reference) · [Tech Stack](#-tech-stack)
</div>

---

## 📸 Overview

PDF Master is a **MERN stack** (MongoDB, Express, React, Node.js) application that provides a suite of powerful PDF tools through an intuitive, modern web interface. Users can upload PDFs or images, process them through various operations, and download the results — all through a responsive dashboard.

---

## ✨ Features

| # | Tool | Description | Backend Library |
|---|------|-------------|-----------------|
| 1 | **Create PDF** | Rich text editor with bold/italic/underline markup | `pdf-lib` |
| 2 | **Image to PDF** | Convert JPG/PNG/WebP images to PDF with drag-and-drop ordering | `pdf-lib` + `sharp` |
| 3 | **Merge PDF** | Combine multiple PDFs into a single document | `pdf-lib` |
| 4 | **Split PDF** | Extract specific pages from a PDF | `pdf-lib` |
| 5 | **Compress PDF** | Reduce file size using Ghostscript or pdf-lib fallback | `Ghostscript` / `pdf-lib` |
| 6 | **Convert PDF** | PDF → DOCX or PDF → JPG conversion | `pdf-parse` + `docx` / `Ghostscript` |
| 7 | **Lock PDF** | Add AES-256 password encryption | `qpdf` |
| 8 | **Unlock PDF** | Remove password protection | `qpdf` |
| 9 | **Rearrange Pages** | Drag-and-drop page reordering with live thumbnails | `pdf-lib` |
| 10 | **Rotate PDF** | Rotate pages by 90°/180°/270° | `pdf-lib` |
| 11 | **Watermark** | Add custom text watermarks with opacity control | `pdf-lib` |

---

## 🏗 Architecture

### High-Level System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  React 18 + TypeScript + Vite + TailwindCSS v4            │  │
│  │  ┌──────────┐  ┌───────────┐  ┌─────────┐  ┌───────────┐  │  │
│  │  │ Landing  │  │ Dashboard │  │ToolPage │  │ Not Found │  │  │
│  │  │  Page    │  │           │  │(Dynamic)│  │   (404)   │  │  │
│  │  └──────────┘  └───────────┘  └─────────┘  └───────────┘  │  │
│  │                      │                                    │  │
│  │              ┌───────┴────────┐                           │  │
│  │              │  API Service   │  (fetch + XMLHttpRequest) │  │
│  │              │   (api.ts)     │                           │  │
│  │              └───────┬────────┘                           │  │
│  └──────────────────────┼────────────────────────────────────┘  │
└─────────────────────────┼───────────────────────────────────────┘
                          │  HTTP (REST API)
                          │  Port 5173 → Port 5000
┌─────────────────────────┼───────────────────────────────────────┐
│                     SERVER (Node.js)                            │
│  ┌──────────────────────┼────────────────────────────────────┐  │
│  │  Express.js + CORS + Multer                               │  │
│  │  ┌──────────┐  ┌─────┴──────┐  ┌──────────────────────┐   │  │
│  │  │Middleware│  │  Routes    │  │   Error Handler      │   │  │
│  │  │(upload,  │  │ /api/pdf/* │  │                      │   │  │
│  │  │ errors)  │  └─────┬──────┘  └──────────────────────┘   │  │
│  │  └──────────┘        │                                    │  │
│  │              ┌───────┴────────┐                           │  │
│  │              │  Controller    │                           │  │
│  │              │(pdfController) │                           │  │
│  │              └───────┬────────┘                           │  │
│  │              ┌───────┴────────┐                           │  │
│  │              │   Service      │  ← Core PDF logic         │  │
│  │              │ (pdfService)   │                           │  │
│  │              └───────┬────────┘                           │  │
│  └──────────────────────┼────────────────────────────────────┘  │
│                         │                                       │
│  ┌──────────────────────┼────────────────────────────────────┐  │
│  │            ┌─────────┴─────────┐                          │  │
│  │            │     MongoDB       │   (File & Job models)    │  │
│  │            └───────────────────┘                          │  │
│  │            ┌───────────────────┐                          │  │
│  │            │   File System     │   (uploads/ directory)   │  │
│  │            └───────────────────┘                          │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Request-Response Flow

```
 User Action          Frontend                 Backend                    Storage
 ───────────          ────────                 ───────                    ───────
     │                    │                        │                        │
     │  Select tool       │                        │                        │
     ├───────────────────►│                        │                        │
     │                    │                        │                        │
     │  Upload file(s)    │  POST /api/pdf/upload  │                        │
     │───────────────────►├───────────────────────►│  Save to disk          │
     │                    │                        ├───────────────────────►│
     │                    │                        │  Create File record    │
     │                    │                        ├───────────────────────►│  MongoDB
     │                    │  { fileIds[] }         │                        │
     │                    │◄───────────────────────┤                        │
     │                    │                        │                        │
     │  Click "Process"   │  POST /api/pdf/process │                        │
     │───────────────────►├───────────────────────►│  Create Job record     │
     │                    │                        ├───────────────────────►│
     │                    │  { jobId }  (202)      │                        │
     │                    │◄───────────────────────┤  Process async ─────┐  │
     │                    │                        │                     │  │
     │                    │  GET /api/pdf/job/:id  │  (polling)          │  │
     │                    ├───────────────────────►│◄────────────────────┘  │
     │                    │  { status, outputFile }│                        │
     │                    │◄───────────────────────┤                        │
     │                    │                        │                        │
     │  Click "Download"  │  GET /api/pdf/download │                        │
     │───────────────────►├───────────────────────►│  Read from disk        │
     │                    │  Binary file stream    │◄───────────────────────┤
     │  ◄─────────────────│◄───────────────────────┤                        │
     │  File downloaded   │                        │                        │
```

---

## 📁 Project Structure

```
PDF Tool/
├── backend/                        # Express.js API Server
│   ├── config/
│   │   └── db.js                   # MongoDB connection setup
│   ├── controllers/
│   │   └── pdfController.js        # Request handlers (7 endpoints)
│   ├── middleware/
│   │   ├── upload.js               # Multer file upload config
│   │   └── errorHandler.js         # Global error handling
│   ├── models/
│   │   ├── File.js                 # Mongoose schema for uploaded files
│   │   └── Job.js                  # Mongoose schema for processing jobs
│   ├── routes/
│   │   └── pdf.js                  # Route definitions
│   ├── services/
│   │   └── pdfService.js           # Core PDF processing logic (1000+ lines)
│   ├── uploads/                    # Temporary file storage
│   ├── server.js                   # App entry point
│   ├── .env                        # Environment variables
│   └── package.json
│
├── frontend/                       # React + Vite SPA
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   │   ├── layout/
│   │   │   │   │   ├── Layout.tsx      # Root layout with Outlet
│   │   │   │   │   ├── Navbar.tsx      # Top navigation bar
│   │   │   │   │   └── Sidebar.tsx     # Sidebar with tool navigation
│   │   │   │   ├── ui/
│   │   │   │   │   ├── FileUploader.tsx  # Drag-and-drop file upload
│   │   │   │   │   ├── Modal.tsx         # Reusable modal dialog
│   │   │   │   │   ├── ProgressBar.tsx   # Upload/process progress
│   │   │   │   │   ├── Button.tsx        # Custom button component
│   │   │   │   │   ├── Card.tsx          # Card component
│   │   │   │   │   └── ... (50+ shadcn/ui components)
│   │   │   │   └── figma/               # Figma design tokens
│   │   │   ├── pages/
│   │   │   │   ├── LandingPage.tsx   # Marketing homepage
│   │   │   │   ├── Dashboard.tsx     # Tool selection grid
│   │   │   │   ├── ToolPage.tsx      # Dynamic tool workspace (42KB)
│   │   │   │   └── NotFound.tsx      # 404 page
│   │   │   ├── services/
│   │   │   │   └── api.ts           # API client layer
│   │   │   ├── routes.tsx           # React Router configuration
│   │   │   └── App.tsx              # Root component
│   │   ├── styles/                  # Global CSS
│   │   └── main.tsx                 # Vite entry point
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
│
└── README.md                       # ← You are here
```

---

## 🔌 API Reference

**Base URL:** `http://localhost:5000/api/pdf`

### Endpoints

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|-------------|
| `POST` | `/upload` | Upload files (max 10) | `multipart/form-data` — field: `files` |
| `POST` | `/process` | Start a processing job | `{ operation, fileIds[], options }` |
| `GET` | `/job/:jobId` | Check job status | — |
| `GET` | `/download/:fileId` | Download processed file | — |
| `GET` | `/pagecount/:fileId` | Get PDF page count | — |
| `GET` | `/thumbnail/:fileId/:page` | Get page thumbnail JPEG | Query: `?width=200` |
| `DELETE` | `/file/:fileId` | Delete a file | — |
| `GET` | `/health` *(root)* | Health check | — |

### Supported Operations

Pass these as the `operation` field in `POST /process`:

```json
"merge" | "split" | "compress" | "rotate" | "lock" | "unlock"
| "watermark" | "rearrange" | "create" | "image-to-pdf" | "convert"
```

### Example: Merge PDFs

```bash
# Step 1: Upload files
curl -X POST http://localhost:5000/api/pdf/upload \
  -F "files=@file1.pdf" \
  -F "files=@file2.pdf"
# Response: { "success": true, "files": [{ "id": "abc123", ... }, { "id": "def456", ... }] }

# Step 2: Process
curl -X POST http://localhost:5000/api/pdf/process \
  -H "Content-Type: application/json" \
  -d '{ "operation": "merge", "fileIds": ["abc123", "def456"] }'
# Response: { "success": true, "jobId": "job789", "status": "processing" }

# Step 3: Poll status
curl http://localhost:5000/api/pdf/job/job789
# Response: { "success": true, "job": { "status": "completed", "outputFile": { "id": "out111" } } }

# Step 4: Download
curl -O http://localhost:5000/api/pdf/download/out111
```

### Operation Options

| Operation | Options | Example |
|-----------|---------|---------|
| `split` | `pages: number[]` | `{ "pages": [0, 2, 4] }` |
| `compress` | `level: "low" \| "medium" \| "high"` | `{ "level": "high" }` |
| `rotate` | `angle: number, pages?: number[]` | `{ "angle": 90, "pages": [0, 1] }` |
| `lock` | `password: string` | `{ "password": "secret123" }` |
| `unlock` | `password: string` | `{ "password": "secret123" }` |
| `watermark` | `text, opacity, fontSize, color` | `{ "text": "DRAFT", "opacity": 0.3 }` |
| `rearrange` | `type: "reverse" \| "custom", order?: number[]` | `{ "type": "custom", "order": [2,0,1] }` |
| `create` | `title, content: string[], textSize, textColor` | `{ "title": "My Doc", "content": ["Hello **world**"] }` |
| `image-to-pdf` | `order?: number[]` | `{ "order": [1, 0, 2] }` |
| `convert` | `format: "docx" \| "jpg"` | `{ "format": "docx" }` |

---

## 🗃 Database Schemas

### File Model

```javascript
{
  originalName: String,      // "report.pdf"
  filename:     String,      // "a1b2c3d4-uuid.pdf" (unique)
  path:         String,      // "./uploads/a1b2c3d4-uuid.pdf"
  size:         Number,      // bytes
  mimetype:     String,      // "application/pdf"
  uploadedAt:   Date,        // auto
  expiresAt:    Date         // auto-delete after 1 hour (TTL index)
}
```

### Job Model

```javascript
{
  operation:   String,       // "merge", "split", etc. (enum)
  status:      String,       // "pending" | "processing" | "completed" | "failed"
  inputFiles:  [ObjectId],   // refs → File
  outputFile:  ObjectId,     // ref → File (null until completed)
  options:     Mixed,        // operation-specific options
  error:       String,       // error message if failed
  createdAt:   Date,
  completedAt: Date
}
```

---

## 🧰 Tech Stack

### Frontend

| Technology | Purpose |
|-----------|---------|
| **React 18** | UI framework with hooks |
| **TypeScript** | Type safety |
| **Vite 6** | Build tool & dev server |
| **TailwindCSS v4** | Utility-first CSS |
| **React Router 7** | Client-side routing |
| **shadcn/ui + Radix UI** | 50+ accessible UI primitives |
| **Lucide React** | Icon library |
| **React DnD** | Drag-and-drop (page rearranging) |
| **Motion (Framer)** | Animations |
| **Sonner** | Toast notifications |
| **Recharts** | Dashboard charts |

### Backend

| Technology | Purpose |
|-----------|---------|
| **Node.js 18+** | Runtime |
| **Express 4** | HTTP framework |
| **MongoDB + Mongoose 8** | Database & ODM |
| **Multer** | Multipart file upload handling |
| **pdf-lib** | PDF creation, merge, split, rotate, watermark |
| **pdf-parse** | Text extraction from PDFs |
| **sharp** | Image processing & format conversion |
| **docx** | DOCX file generation |
| **archiver** | ZIP archive creation |
| **uuid** | Unique filename generation |

### System Tools (Optional, for enhanced features)

| Tool | Purpose | Install |
|------|---------|---------|
| **Ghostscript** | High-quality PDF compression & JPG rendering | `choco install ghostscript` |
| **qpdf** | AES-256 PDF encryption/decryption | `choco install qpdf` |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB** (local or Atlas)
- **Ghostscript** *(optional — for compression & image conversion)*
- **qpdf** *(optional — for lock/unlock)*

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/pdf-master.git
cd pdf-master

# 2. Setup Backend
cd backend
cp .env.example .env          # Edit with your MongoDB URI
npm install

# 3. Setup Frontend
cd ../frontend
npm install
```

### Environment Variables

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/pdftool
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800
CLIENT_URL=http://localhost:5173
```

### Running the App

```bash
# Terminal 1: Start Backend
cd backend
npm run dev              # Runs on http://localhost:5000

# Terminal 2: Start Frontend
cd frontend
npm run dev              # Runs on http://localhost:5173
```

---

## 🔒 Security Features

- **File auto-expiry**: Uploaded files are automatically deleted after **1 hour** via MongoDB TTL index
- **AES-256 encryption**: PDF lock uses industry-standard encryption via qpdf
- **File type validation**: Only PDF, JPG, PNG, WebP, and DOCX files are accepted
- **File size limit**: Maximum 50MB per file (configurable)
- **CORS protection**: Only the configured client URL can access the API

---

## 📄 License

This project is licensed under the MIT License.

---

<div align="center">

**Built with ❤️ using the MERN Stack**

</div>

