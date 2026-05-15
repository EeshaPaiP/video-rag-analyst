# 🚀 Video Performance RAG Engine

A professional-grade RAG (Retrieval-Augmented Generation) tool that analyzes and compares YouTube video content. Built for high performance and zero operating costs using open-source embeddings and LPU inference.

## 🛠️ The Tech Stack
- Framework: Next.js 16 (App Router)
- AI Orchestration: LangChain.js
- LLM: Llama 3.3 70B via Groq (Sub-second inference)
- Vector DB: Pinecone (Serverless)
- Embeddings: `BAAI/bge-large-en-v1.5` via Hugging Face (1024-dim)
- Transcription: `youtube-transcript`

## 🏗️ Architectural Decisions (The "1% Engineer" Edge)
- Cost Optimization: Replaced paid OpenAI embeddings with open-source Hugging Face models, reducing marginal cost per user to $0.
- Multi-Namespace RAG: Implemented URL-encoded namespaces in Pinecone to allow isolated, side-by-side comparison of different video datasets without context contamination.
- Defensive Programming: Integrated request-id-based logging and manual vector validation to handle 503 "cold starts" from inference providers.

## 🚦 Getting Started
1. Clone the repo.
2. Create a `.env.local` with the following:
   - `PINECONE_API_KEY`
   - `PINECONE_INDEX_NAME`
   - `GROQ_API_KEY`
   - `HUGGINGFACEHUB_API_TOKEN`
3. Run `npm install` and `npm run dev`.