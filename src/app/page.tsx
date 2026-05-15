"use client";

import { useState } from "react";
import { Video, Send, Loader2, BarChart3, CheckCircle2, AlertCircle } from "lucide-react";

export default function Home() {
  const [urlA, setUrlA] = useState("");
  const [urlB, setUrlB] = useState("");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [ingesting, setIngesting] = useState(false);
  const [chatHistory, setChatHistory] = useState<{ role: "user" | "ai"; content: string }[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const handleAnalyze = async () => {
    setIngesting(true);
    setStatus("Analyzing video content...");
    
    try {
      // Process both URLs
      const results = await Promise.all([
        fetch("/api/ingest", { method: "POST", body: JSON.stringify({ url: urlA }) }),
        fetch("/api/ingest", { method: "POST", body: JSON.stringify({ url: urlB }) })
      ]);

      const dataA = await results[0].json();
      const dataB = await results[1].json();

      if (dataA.error || dataB.error) {
        throw new Error(dataA.error || dataB.error);
      }

      setStatus("Analysis Ready");
      setChatHistory([{ role: "ai", content: "Analysis complete. I've indexed both videos. Would you like to compare their hooks or the density of information provided?" }]);
    } catch (err: any) {
      alert(err.message);
      setStatus(null);
    } finally {
      setIngesting(false);
    }
  };

  const handleChat = async () => {
    if (!question) return;
    const userMsg = question;
    setQuestion("");
    setChatHistory(prev => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: userMsg, urlA, urlB })
      });
      const data = await res.json();
      setChatHistory(prev => [...prev, { role: "ai", content: data.text }]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black min-h-screen text-zinc-900 dark:text-zinc-100">
      <main className="flex flex-1 w-full max-w-6xl flex-col items-center py-12 px-6">
        
        <div className="w-full mb-12 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tighter flex items-center gap-3">
              <BarChart3 className="text-blue-600" /> Video Performance Engine
            </h1>
            <p className="text-zinc-500 mt-2">Compare content hooks and pacing using RAG & Llama 3.</p>
          </div>
        </div>

        <div className="w-full flex flex-col md:flex-row gap-8">
          {/* Inputs */}
          <div className="flex-1 space-y-6">
            <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-zinc-400">YouTube URL A</label>
                <input 
                  value={urlA} onChange={(e) => setUrlA(e.target.value)}
                  placeholder="https://youtube.com/..." 
                  className="w-full p-4 rounded-xl border border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-zinc-400">YouTube URL B</label>
                <input 
                  value={urlB} onChange={(e) => setUrlB(e.target.value)}
                  placeholder="https://youtube.com/..." 
                  className="w-full p-4 rounded-xl border border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700"
                />
              </div>
              <button 
                onClick={handleAnalyze} disabled={ingesting || !urlA || !urlB}
                className="w-full bg-blue-600 text-white p-4 rounded-xl font-bold hover:bg-blue-700 disabled:bg-zinc-300 transition-all flex justify-center items-center gap-2"
              >
                {ingesting ? <Loader2 className="animate-spin" /> : "Analyze & Compare"}
              </button>
              {status && <p className="text-center text-sm text-green-600 font-medium">{status}</p>}
            </div>
          </div>

          {/* Chat Area */}
          <div className="flex-[1.5] bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 h-[550px] flex flex-col shadow-xl overflow-hidden">
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {chatHistory.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 text-center space-y-2">
                  <AlertCircle size={40} className="opacity-20" />
                  <p className="italic">Enter YouTube URLs and click analyze to start the performance delta report.</p>
                </div>
              ) : (
                chatHistory.map((msg, i) => (
                  <div key={i} className={`p-4 rounded-2xl max-w-[85%] ${msg.role === 'user' ? 'bg-blue-600 text-white ml-auto' : 'bg-zinc-100 dark:bg-zinc-800 mr-auto'}`}>
                    {msg.content}
                  </div>
                ))
              )}
            </div>
            <div className="p-4 bg-zinc-50 dark:bg-black border-t border-zinc-100 dark:border-zinc-800 flex gap-2">
              <input 
                value={question} onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleChat()}
                placeholder="Ask about the comparison..." 
                className="flex-1 p-3 bg-transparent outline-none"
              />
              <button onClick={handleChat} className="p-3 bg-blue-600 rounded-xl text-white"><Send size={18}/></button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}