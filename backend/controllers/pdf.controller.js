import { QdrantVectorStore } from "@langchain/qdrant";
import { queue } from "../queue/index.js";
import { OllamaEmbeddings } from "@langchain/ollama";
import ai from "../config/gemini.js";

export const uploadPdf = async (req, res) => {
  const { file } = req;

  if (!file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  await queue.add(
    "file-ready",
    JSON.stringify({
      fileName: file.originalname,
      filePath: file.path,
      destination: file.destination,
      size: file.size,
    })
  );

  return res.status(200).json({ message: "File uploaded successfully" });
};

export const searchPdf = async (req, res) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ message: "No query provided" });
  }
  try {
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

    const retriever = vectorStore.asRetriever({
      k: 2,
    });
    const results = await retriever.invoke(query);
    console.log(results);

    const system_Prompt = `You are a highly skilled AI assistant. Your task is to answer a user's question based on a set of provided text sources from a document.

Follow these rules precisely:
1.  Formulate a comprehensive answer to the "Question" by synthesizing information only from the "Content" of the provided "Sources".
2.  Do not use any external knowledge.
3.  After providing the answer, you **MUST** add a "References" section.
4.  In the "References" section, list the "Source" identifier (e.g., "Page 4") for every source you used to construct your answer.
5.  If the provided sources do not contain the information needed to answer the question, you must state: "I could not find an answer in the provided document sections." and do not include a "References" section.

---

**Sources:**
${results}
`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      system: system_Prompt,
      contents: query,
    });
    const text = response.candidates[0].content.parts[0].text;
    console.log(text);
    return res.status(200).json({ results, text });
  } catch (error) {
    console.error("Error processing search:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
