/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ShieldAlert, ShieldCheck, ShieldQuestion, ExternalLink, Loader2, PlayCircle, Info, RefreshCcw } from 'lucide-react';
import { factCheckVideo, FactCheckResult, Claim } from './lib/gemini.ts';
import { cn } from './lib/utils.ts';
import ReactMarkdown from 'react-markdown';

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FactCheckResult | null>(null);
  const [videoData, setVideoData] = useState<{ title: string; thumbnail: string; author: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setVideoData(null);

    try {
      // 1. Fetch metadata via our backend proxy
      const metaResponse = await fetch(`/api/yt-metadata?url=${encodeURIComponent(url)}`);
      const metaData = await metaResponse.json();
      
      if (metaData.error || !metaData.title) {
        throw new Error("Could not retrieve video information. Please check the URL.");
      }

      setVideoData({
        title: metaData.title,
        thumbnail: metaData.thumbnail_url,
        author: metaData.author_name
      });

      // 2. Perform fact check
      const factCheck = await factCheckVideo(metaData.title, url);
      setResult(factCheck);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg selection:bg-accent/30 flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-5xl flex flex-col md:flex-row justify-between items-center mb-12 gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-accent rounded-sm flex items-center justify-center brutal-border shadow-[4px_4px_0px_0px_rgba(59,130,246,0.3)]">
            <ShieldCheck className="text-white w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-mono font-bold tracking-tighter uppercase italic">Veritas AI</h1>
            <p className="text-xs text-ink-dim font-mono tracking-widest uppercase">YouTube Fact Engine</p>
          </div>
        </div>
        <div className="flex gap-4 text-xs font-mono uppercase text-ink-dim">
          <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> System Active</span>
          <span className="opacity-50">v1.2.0-beta</span>
        </div>
      </motion.header>

      {/* Hero / Input */}
      <motion.div 
        layout
        className={cn(
          "w-full max-w-3xl transition-all duration-500",
          result || videoData ? "mb-12" : "mt-[10vh]"
        )}
      >
        <form onSubmit={handleSubmit} className="relative group">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-ink-dim group-focus-within:text-accent transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder="PASTE YOUTUBE VIDEO URL..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            className="w-full bg-surface/50 brutal-border p-5 pl-12 font-mono text-sm focus:outline-none focus:ring-1 focus:ring-accent transition-all placeholder:text-ink-dim/30"
          />
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="absolute inset-y-2 right-2 px-6 bg-accent text-white font-mono text-xs font-bold uppercase transition-all hover:bg-accent/80 disabled:opacity-50 disabled:cursor-not-allowed brutal-border"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Analyze"}
          </button>
        </form>
        {error && (
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-3 text-red-500 text-xs font-mono flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4" /> {error}
          </motion.p>
        )}
      </motion.div>

      {/* Results Main Area */}
      <AnimatePresence mode="wait">
        {(videoData || loading) && (
          <motion.main 
            key="results"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Left: Video & Summary */}
            <div className="lg:col-span-5 space-y-6">
              {videoData && (
                <section className="glass-panel p-6 space-y-4">
                  <div className="relative aspect-video overflow-hidden border border-border group">
                    <img 
                      src={videoData.thumbnail} 
                      alt="Thumbnail" 
                      className="w-full h-full object-cover grayscale-[0.5] group-hover:grayscale-0 transition-all duration-700"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <PlayCircle className="w-12 h-12 text-white/80" />
                    </div>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold leading-tight">{videoData.title}</h2>
                    <p className="text-sm text-ink-dim mt-1 font-mono">{videoData.author}</p>
                  </div>
                </section>
              )}

              <section className="glass-panel p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h3 className="font-mono text-xs font-bold uppercase flex items-center gap-2">
                    <Info className="w-4 h-4 text-accent" /> Assessment Summary
                  </h3>
                </div>
                {loading ? (
                  <div className="space-y-4 animate-pulse">
                    <div className="h-4 bg-border w-full rounded" />
                    <div className="h-4 bg-border w-5/6 rounded" />
                    <div className="h-4 bg-border w-4/6 rounded" />
                  </div>
                ) : result ? (
                  <div className="text-sm text-ink/90 leading-relaxed italic border-l-2 border-accent pl-4">
                    {result.summary}
                  </div>
                ) : null}
              </section>
            </div>

            {/* Right: Fact Check Cards */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center justify-between px-2">
                <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-ink-dim flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" /> Claim Verifications
                </h3>
                {loading && (
                  <div className="flex items-center gap-2 text-[10px] font-mono text-accent animate-pulse">
                    <RefreshCcw className="w-3 h-3 animate-spin" /> VERIFYING CLAIMS...
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="glass-panel p-6 h-40 animate-pulse bg-surface/30" />
                  ))
                ) : result?.claims.map((claim, idx) => (
                  <ClaimCard key={idx} claim={claim} index={idx} />
                ))}
              </div>
            </div>
          </motion.main>
        )}
      </AnimatePresence>

      <footer className="mt-auto py-12 text-center text-[10px] font-mono uppercase tracking-[0.2em] text-ink-dim opacity-30 select-none">
        Decentralized Truth Verification Protocol // AI STICK DATIA
      </footer>
    </div>
  );
}

function ClaimCard({ claim, index }: { claim: Claim; index: number }) {
  const verdictColors = {
    'True': 'text-verdict-true border-verdict-true/30 bg-verdict-true/5',
    'False': 'text-verdict-false border-verdict-false/30 bg-verdict-false/5',
    'Mixed': 'text-verdict-mixed border-verdict-mixed/30 bg-verdict-mixed/5',
    'Unverified': 'text-ink-dim border-border bg-surface/20'
  };

  const VerdictIcon = claim.verdict === 'True' ? ShieldCheck : 
                      claim.verdict === 'False' ? ShieldAlert : ShieldQuestion;

  return (
    <motion.div
      initial={{ x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ delay: index * 0.1 }}
      className="glass-panel group hover:border-accent/40 transition-colors"
    >
      <div className="p-6">
        <div className="flex justify-between items-start mb-4 gap-4">
          <h4 className="text-lg font-medium leading-snug">{claim.text}</h4>
          <div className={cn(
            "px-3 py-1 text-[10px] uppercase font-bold tracking-tighter flex items-center gap-1.5 border rounded-sm shrink-0",
            verdictColors[claim.verdict]
          )}>
            <VerdictIcon className="w-3 h-3" />
            {claim.verdict}
          </div>
        </div>
        
        <div className="text-sm text-ink-dim mb-6 prose prose-invert prose-sm max-w-none">
          <ReactMarkdown>{claim.explanation}</ReactMarkdown>
        </div>

        {claim.sources.length > 0 && (
          <div className="space-y-2">
            <p className="text-[10px] uppercase font-bold text-accent/70 tracking-widest mb-2">Sources Found</p>
            <div className="flex flex-wrap gap-2">
              {claim.sources.map((source, i) => (
                <a 
                  key={i} 
                  href={source.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs bg-bg/50 border border-border px-3 py-1.5 flex items-center gap-2 hover:border-accent transition-colors truncate max-w-[240px]"
                >
                  <span className="truncate">{source.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="h-1 w-0 group-hover:w-full bg-accent transition-all duration-700 ease-in-out" />
    </motion.div>
  );
}
