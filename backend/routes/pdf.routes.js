import express from "express";
import upload from "../multer/index.js";
import { uploadPdf, searchPdf } from "../controllers/pdf.controller.js";
const router = express.Router();

router.post("/upload", upload.single("pdf"), uploadPdf);
router.post("/chat", searchPdf);

export default router;
