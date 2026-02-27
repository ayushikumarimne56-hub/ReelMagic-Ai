import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Sparkles, 
  Video, 
  CreditCard, 
  History, 
  Zap, 
  Crown, 
  Loader2, 
  Play, 
  Download,
  Key,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types
interface User {
  id: string;
  email: string;
  credits: number;
  is_premium: boolean;
  total_generations: number;
  level: string;
  referral_code: string;
}

interface VideoRecord {
  id: string;
  prompt: string;
  video_url: string;
  created_at: string;
}

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

const USER_EMAIL = "ayushikumarimne56@gmail.com"; // From context

const STYLES = [
  { id: 'bollywood', name: 'Bollywood Cinematic', icon: '🎥', prompt: 'Bollywood cinematic style, vibrant colors, dramatic lighting, slow motion, high production value' },
  { id: 'scifi', name: 'Sci-Fi Neon', icon: '🌌', prompt: 'Cyberpunk sci-fi style, neon lights, futuristic atmosphere, high tech, blade runner aesthetic' },
  { id: 'royal', name: 'Royal Luxury', icon: '👑', prompt: 'Royal luxury aesthetic, gold accents, elegant lighting, majestic atmosphere, high class' },
  { id: 'mythic', name: 'Mythic Divine', icon: '🕉', prompt: 'Mythic divine atmosphere, ethereal lighting, ancient gods aesthetic, spiritual, majestic' },
  { id: 'horror', name: 'Horror Dark', icon: '👻', prompt: 'Dark horror aesthetic, eerie lighting, suspenseful atmosphere, cinematic shadows, spooky' },
  { id: 'emotional', name: 'Emotional Slow-Mo', icon: '🌅', prompt: 'Emotional slow motion, warm sunset lighting, cinematic depth of field, touching atmosphere' },
];

const MUSIC_MOODS = [
  { id: 'epic', name: 'Epic', icon: '⚔️' },
  { id: 'emotional', name: 'Emotional', icon: '🎻' },
  { id: 'motivational', name: 'Motivational', icon: '🚀' },
  { id: 'horror', name: 'Horror', icon: '🎹' },
  { id: 'romantic', name: 'Romantic', icon: '💖' },
];

const BADGES: Record<string, string> = {
  'Bronze Creator': '🥉',
  'Silver Artist': '🥈',
  'Gold Director': '🥇',
  'Diamond Filmmaker': '💎',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(STYLES[0]);
  const [selectedMusic, setSelectedMusic] = useState(MUSIC_MOODS[0]);
  const [quality, setQuality] = useState<'720p' | '1080p' | '4k'>('720p');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [currentVideo, setCurrentVideo] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [showReferral, setShowReferral] = useState(false);
  const [referralCode, setReferralCode] = useState('');

  useEffect(() => {
    checkApiKey();
    fetchUser();
  }, []);

  const checkApiKey = async () => {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    setHasApiKey(hasKey);
    setLoading(false);
  };

  const fetchUser = async () => {
    try {
      const res = await fetch(`/api/user/${USER_EMAIL}`);
      const data = await res.json();
      setUser(data);
      fetchVideos(data.id);
    } catch (err) {
      console.error("Failed to fetch user", err);
    }
  };

  const fetchVideos = async (userId: string) => {
    try {
      const res = await fetch(`/api/videos/${userId}`);
      const data = await res.json();
      setVideos(data);
    } catch (err) {
      console.error("Failed to fetch videos", err);
    }
  };

  const handleSelectKey = async () => {
    await window.aistudio.openSelectKey();
    setHasApiKey(true);
  };

  const calculateCost = () => {
    let cost = 40;
    if (quality === '4k') cost = 80;
    if (quality === '1080p') cost = 60;
    return cost;
  };

  const enhancePrompt = async () => {
    if (!prompt.trim()) return;
    setIsEnhancing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Enhance this simple video prompt into a highly detailed, cinematic, and viral AI video prompt. Keep it under 50 words. Prompt: "${prompt}"`,
      });
      setPrompt(response.text || prompt);
    } catch (err) {
      console.error(err);
    } finally {
      setIsEnhancing(false);
    }
  };

  const claimDailyReward = async () => {
    try {
      const res = await fetch('/api/daily-reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: USER_EMAIL })
      });
      if (res.ok) {
        alert("20 Credits claimed!");
        fetchUser();
      } else {
        alert("Already claimed today!");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const submitReferral = async () => {
    try {
      const res = await fetch('/api/referral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: USER_EMAIL, code: referralCode })
      });
      if (res.ok) {
        alert("Referral successful! Credits added.");
        fetchUser();
        setShowReferral(false);
      } else {
        alert("Invalid referral code.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const generateVideo = async () => {
    if (!prompt.trim() || !user) return;
    const cost = calculateCost();
    if (user.credits < cost) {
      alert("Insufficient credits! Please upgrade to Premium or invite friends.");
      return;
    }

    setIsGenerating(true);
    setStatusMessage('Initializing Royal Magic...');
    
    try {
      // 1. Deduct credits
      const deductRes = await fetch('/api/credits/deduct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, amount: cost })
      });
      
      if (!deductRes.ok) throw new Error("Credit deduction failed");
      const updatedUser = await deductRes.json();
      setUser(updatedUser);

      // 2. Call Gemini Veo
      setStatusMessage(`Dreaming up your ${selectedStyle.name} masterpiece...`);
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const finalPrompt = `${selectedStyle.prompt}. ${prompt}. Cinematic lighting, high resolution.`;
      
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: finalPrompt,
        config: {
          numberOfVideos: 1,
          resolution: quality === '4k' ? '1080p' : quality, // Veo fast supports up to 1080p
          aspectRatio: '16:9'
        }
      });

      // 3. Poll for completion
      while (!operation.done) {
        setStatusMessage('Rendering pixels with AI magic... (this may take a minute)');
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) throw new Error("Video generation failed");

      // 4. Fetch the video file
      setStatusMessage('Finalizing your reel with ' + selectedMusic.name + ' music...');
      const videoResponse = await fetch(downloadLink, {
        method: 'GET',
        headers: {
          'x-goog-api-key': process.env.GEMINI_API_KEY || '',
        },
      });
      
      const blob = await videoResponse.blob();
      const videoUrl = URL.createObjectURL(blob);
      setCurrentVideo(videoUrl);

      // 5. Save to history
      await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.id, 
          prompt: prompt, 
          style: selectedStyle.id,
          music: selectedMusic.id,
          quality: quality,
          videoUrl: videoUrl 
        })
      });

      fetchVideos(user.id);
      setPrompt('');
    } catch (err) {
      console.error(err);
      alert("Something went wrong during generation. Please try again.");
    } finally {
      setIsGenerating(false);
      setStatusMessage('');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!hasApiKey) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-gold max-w-md w-full p-8 rounded-3xl text-center space-y-6"
        >
          <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto">
            <Key className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="text-3xl font-bold font-serif text-gold">Unlock ReelMagic</h1>
          <p className="text-white/60">
            To generate cinematic AI videos, you need to connect your Google AI Studio API key.
          </p>
          <button onClick={handleSelectKey} className="btn-gold w-full flex items-center justify-center gap-2">
            Connect API Key <ChevronRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto min-h-screen p-4 md:p-8 space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Video className="w-7 h-7 text-black" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-serif italic text-gold">ReelMagic AI</h1>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-amber-500/80">{BADGES[user?.level || 'Bronze Creator']} {user?.level}</span>
              <span className="text-white/20">•</span>
              <span className="text-white/40">{user?.total_generations} Reels Created</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={claimDailyReward} className="glass px-4 py-2 rounded-full text-xs font-bold hover:bg-white/10 transition-all">
            🎁 Daily Reward
          </button>
          <div className="glass px-4 py-2 rounded-full flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span className="font-mono text-sm font-bold">{user?.credits} Credits</span>
          </div>
          <button onClick={() => setShowReferral(true)} className="btn-gold px-4 py-2 text-xs">
            Invite & Earn
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Generator Section */}
        <div className="lg:col-span-8 space-y-6">
          <div className="glass-gold rounded-3xl p-6 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white/60 text-sm">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Enter your idea</span>
                </div>
                <button 
                  onClick={enhancePrompt}
                  disabled={isEnhancing || !prompt.trim()}
                  className="text-xs font-bold text-amber-500 hover:text-amber-400 flex items-center gap-1 transition-all disabled:opacity-30"
                >
                  {isEnhancing ? <Loader2 className="w-3 h-3 animate-spin" /> : '✨ Enhance Prompt'}
                </button>
              </div>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A cinematic shot of a neon-lit cyberpunk city..."
                className="w-full h-24 bg-transparent border-none focus:ring-0 text-lg resize-none placeholder:text-white/20"
                disabled={isGenerating}
              />
            </div>

            {/* Style Selection */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Cinematic Style</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setSelectedStyle(style)}
                    className={`p-3 rounded-2xl text-left transition-all flex items-center gap-3 ${
                      selectedStyle.id === style.id 
                      ? 'bg-amber-500 text-black font-bold shadow-lg shadow-amber-500/20' 
                      : 'glass hover:bg-white/10'
                    }`}
                  >
                    <span className="text-xl">{style.icon}</span>
                    <span className="text-xs">{style.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Music & Quality */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Background Music</h3>
                <div className="flex flex-wrap gap-2">
                  {MUSIC_MOODS.map((mood) => (
                    <button
                      key={mood.id}
                      onClick={() => setSelectedMusic(mood)}
                      className={`px-3 py-2 rounded-xl text-xs transition-all flex items-center gap-2 ${
                        selectedMusic.id === mood.id 
                        ? 'bg-white text-black font-bold' 
                        : 'glass hover:bg-white/10'
                      }`}
                    >
                      <span>{mood.icon}</span>
                      <span>{mood.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-white/40">Video Quality</h3>
                <div className="flex gap-2">
                  {(['720p', '1080p', '4k'] as const).map((q) => (
                    <button
                      key={q}
                      onClick={() => setQuality(q)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                        quality === q 
                        ? 'bg-amber-500 text-black' 
                        : 'glass hover:bg-white/10'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-white/10">
              <div className="flex flex-col">
                <span className="text-xs text-white/40">Estimated Cost</span>
                <span className="text-lg font-bold text-amber-500">{calculateCost()} Credits</span>
              </div>
              <button 
                onClick={generateVideo}
                disabled={isGenerating || !prompt.trim()}
                className="btn-gold flex items-center gap-2 px-10"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating Magic...
                  </>
                ) : (
                  <>
                    Generate Reel
                    <Zap className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Status Message */}
          <AnimatePresence>
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="text-center py-4"
              >
                <p className="text-amber-500 font-serif italic animate-pulse">{statusMessage}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Preview Section */}
          <AnimatePresence>
            {currentVideo && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-gold rounded-3xl overflow-hidden aspect-video relative group"
              >
                <video 
                  src={currentVideo} 
                  controls 
                  autoPlay 
                  loop 
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a 
                    href={currentVideo} 
                    download="reelmagic-video.mp4"
                    className="p-3 bg-black/50 backdrop-blur-md rounded-full hover:bg-amber-500 transition-colors"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                </div>
                {!user?.is_premium && (
                  <div className="absolute bottom-4 left-4 glass px-3 py-1 rounded-lg text-[10px] font-bold text-white/40 uppercase tracking-widest">
                    ReelMagic AI
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sidebar / History */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass rounded-3xl p-6 h-full flex flex-col">
            <h2 className="font-bold flex items-center gap-2 mb-6">
              <History className="w-4 h-4 text-amber-500" />
              Your Gallery
            </h2>
            
            <div className="flex-1 space-y-4 overflow-y-auto max-h-[800px] pr-2">
              {videos.length === 0 ? (
                <div className="text-center py-12 text-white/20">
                  <Video className="w-12 h-12 mx-auto mb-4 opacity-10" />
                  <p className="text-sm">No videos yet</p>
                </div>
              ) : (
                videos.map((vid) => (
                  <motion.div 
                    key={vid.id}
                    layoutId={vid.id}
                    className="group relative rounded-2xl overflow-hidden aspect-video bg-white/5 cursor-pointer hover:ring-2 ring-amber-500/50 transition-all"
                    onClick={() => setCurrentVideo(vid.video_url)}
                  >
                    <video src={vid.video_url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                      <Play className="w-8 h-8 fill-white" />
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            <div className="mt-6 p-5 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 space-y-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-black" />
                <span className="font-bold text-sm text-black">Royal Premium</span>
              </div>
              <p className="text-[10px] text-black/80 font-medium">4K Ultra HD • No Watermark • Fast Rendering • Exclusive Styles</p>
              <button className="w-full py-2 bg-black text-amber-500 rounded-xl text-xs font-bold hover:bg-black/90 transition-colors">
                Upgrade for ₹99
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Referral Modal */}
      <AnimatePresence>
        {showReferral && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="glass-gold max-w-md w-full p-8 rounded-3xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gold">Invite & Earn</h2>
                <button onClick={() => setShowReferral(false)} className="text-white/40 hover:text-white">✕</button>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-white/60">Your Referral Code</p>
                <div className="bg-white/10 p-4 rounded-2xl flex justify-between items-center border border-amber-500/20">
                  <span className="font-mono text-xl font-bold text-amber-500">{user?.referral_code}</span>
                  <button onClick={() => {
                    navigator.clipboard.writeText(user?.referral_code || '');
                    alert("Copied!");
                  }} className="text-xs font-bold text-white/40 hover:text-white">Copy</button>
                </div>
                <p className="text-[10px] text-white/40">Share this code with friends. They get 50 credits, you get 200!</p>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-white/60">Have a code?</p>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="ENTER CODE"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 text-sm focus:border-amber-500/50 outline-none"
                  />
                  <button onClick={submitReferral} className="btn-gold py-2 px-6 text-xs">Apply</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="pt-12 pb-8 text-center text-white/20 text-xs flex flex-col items-center gap-4">
        <p>© 2024 ReelMagic AI. The Royal Version.</p>
      </footer>
    </div>
  );
}
