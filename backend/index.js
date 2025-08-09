import express from "express";
import pdfRoutes from "./routes/pdf.routes.js";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "*" }));

app.use(express.json());

app.use("/api/pdf", pdfRoutes); // pdfRoutes

app.listen(PORT, () => {
  console.log(`server is running on port : http://localhost:${PORT}`);
});
