import { Worker } from "bullmq";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { OllamaEmbeddings } from "@langchain/ollama";
import { QdrantVectorStore } from "@langchain/qdrant";
import dotenv from "dotenv";
dotenv.config();

const worker = new Worker(
  "file-upload-queue",
  async (job) => {
    try {
      console.log(job.data);
      const data = JSON.parse(job.data);
      const loader = new PDFLoader(data.filePath);
      const docs = await loader.load();
      const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
      });
      const chunks = await textSplitter.splitDocuments(docs);
      // console.log(chunks[2].pageContent);
      // console.log(chunks[2].metadata);
      const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text", // Default value
        baseUrl: "http://localhost:11434", // Default value
      });

      const vectorStore = await QdrantVectorStore.fromExistingCollection(
        embeddings,
        {
          collectionName: "pdf-collection",
          url: "http://localhost:6333",
        }
      );
      await vectorStore.addDocuments(chunks);
      console.log("vectorStore", vectorStore);
    } catch (error) {
      console.error("Error processing job:", error);
    }
  },
  { concurrency: 100, connection: { host: "localhost", port: 6379 } }
);
