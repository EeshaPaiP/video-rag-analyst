import { NextRequest, NextResponse } from 'next/server';
import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from "@langchain/pinecone";
import { HuggingFaceInferenceEmbeddings } from "@langchain/community/embeddings/hf";
import { ChatGroq } from "@langchain/groq";
import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";

export async function POST(req: NextRequest) {
  const chatId = Math.random().toString(36).substring(7);
  console.log(`\n[${chatId}] 💬 CHAT START`);

  try {
    const { message, urlA, urlB } = await req.json();
    console.log(`[${chatId}] ❓ Query: ${message}`);

    const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
    const index = pc.Index(process.env.PINECONE_INDEX_NAME || "projectwebiste");
    
    const embeddings = new HuggingFaceInferenceEmbeddings({
      model: "BAAI/bge-large-en-v1.5",
      apiKey: process.env.HUGGINGFACEHUB_API_TOKEN,
    });

    const model = new ChatGroq({
      apiKey: process.env.GROQ_API_KEY,
      model: "llama-3.3-70b-versatile",
      temperature: 0.2,
    });

    const getContext = async (url: string, label: string) => {
      console.log(`[${chatId}] 🔍 Fetching context for Video ${label}...`);
      try {
        const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
          pineconeIndex: index,
          namespace: encodeURIComponent(url),
        });
        const results = await vectorStore.similaritySearch(message, 3);
        console.log(`[${chatId}] ✅ Video ${label} context retrieved (${results.length} chunks).`);
        return results.map(r => r.pageContent).join("\n---\n");
      } catch (e) {
        console.error(`[${chatId}] ❌ Video ${label} Context Error:`, e);
        return "No data found.";
      }
    };

    const [contextA, contextB] = await Promise.all([
      getContext(urlA, "A"), 
      getContext(urlB, "B")
    ]);

    console.log(`[${chatId}] 🧠 Generating AI Analysis...`);
    const prompt = PromptTemplate.fromTemplate(`
      Role: Expert Video Analyst.
      Video A: {contextA}
      Video B: {contextB}
      User Question: {question}
      Compare hooks and pacing. 
    `);

    const chain = RunnableSequence.from([prompt, model, new StringOutputParser()]);
    const response = await chain.invoke({ contextA, contextB, question: message });

    console.log(`[${chatId}] ✨ CHAT SUCCESSFUL!`);
    return NextResponse.json({ text: response });
  } catch (error: any) {
    console.error(`[${chatId}] 💥 CHAT FAILURE:`, error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}