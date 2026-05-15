import { NextRequest, NextResponse } from 'next/server';
import { Pinecone } from '@pinecone-database/pinecone';
import { YoutubeTranscript } from 'youtube-transcript';
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { HuggingFaceInferenceEmbeddings } from "@langchain/community/embeddings/hf";

export async function POST(req: NextRequest) {
  const requestId = Math.random().toString(36).substring(7);
  console.log(`\n[${requestId}] 🚀 INGESTION START`);

  try {
    const { url } = await req.json();
    if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 });

    // 1. Fetch Transcript
    const videoId = url.split('v=')[1]?.split('&')[0] || url.split('/').pop()?.split('?')[0];
    const transcript = await YoutubeTranscript.fetchTranscript(videoId);
    const textContent = transcript.map(t => t.text).join(" ");
    console.log(`[${requestId}] ✅ Transcript extracted (${textContent.length} chars)`);

    // 2. Chunking
    const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });
    const chunks = await splitter.splitText(textContent);
    console.log(`[${requestId}] ✅ Generated ${chunks.length} chunks`);

    // 3. Generate Embeddings
    console.log(`[${requestId}] 🤖 Generating Embeddings via Hugging Face...`);
    const embeddingsModel = new HuggingFaceInferenceEmbeddings({
      model: "BAAI/bge-large-en-v1.5",
      apiKey: process.env.HUGGINGFACEHUB_API_TOKEN,
    });

    const vectors = await embeddingsModel.embedDocuments(chunks);
    console.log(`[${requestId}] ✅ Successfully embedded ${vectors.length} vectors`);

    if (vectors.length === 0) {
      throw new Error("AI Model returned no data. Please retry in 10 seconds.");
    }

    // 4. Manual Pinecone Upsert (FIXED SYNTAX)
    console.log(`[${requestId}] 🌲 Connecting to Pinecone...`);
    const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
    const index = pc.Index(process.env.PINECONE_INDEX_NAME!);

    // Map chunks to the format Pinecone v3+ expects
    const pineconeRecords = vectors.map((vector, i) => ({
      id: `${requestId}-${i}`,
      values: vector,
      metadata: { 
        text: chunks[i], 
        source: url 
      },
    }));

    console.log(`[${requestId}] 📤 Upserting ${pineconeRecords.length} records...`);
    
    /**
     * THE FIX:
     * We pass an object containing the 'records' array.
     * Even when using .namespace(), the data must be wrapped.
     */
    await index.namespace(encodeURIComponent(url)).upsert({
  records: pineconeRecords
});

    console.log(`[${requestId}] 🎉 INGESTION SUCCESSFUL!`);
    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error(`[${requestId}] ❌ ERROR:`, error.message);
    const isModelLoading = error.message.includes("loading") || error.message.includes("503");
    return NextResponse.json({ 
      error: isModelLoading ? "AI Model is starting up. Please wait 15 seconds and try again." : error.message 
    }, { status: isModelLoading ? 503 : 500 });
  }
}