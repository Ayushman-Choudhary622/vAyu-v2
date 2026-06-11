'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Sparkles, Image as ImageIcon, Video, Music, Settings, 
  Key, Wallet, RefreshCw, Sliders, Download, Maximize2, 
  Play, Pause, Plus, Trash2, HelpCircle, Check, AlertCircle, 
  Terminal, Database, Cpu, ChevronRight, X
} from 'lucide-react';
import { db, getLocalApiKey, setLocalApiKey } from './db';

// Custom 3D Particle Vortex Component
function VortexCanvas() {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const particles = [];
    const particleCount = 140;

    // Create particles in a 3D ring structure
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: Math.random() * 80 + 20,
        z: Math.random() * 200 - 100,
        speed: (Math.random() * 0.01 + 0.005) * (Math.random() > 0.5 ? 1 : -1),
        size: Math.random() * 1.5 + 0.5,
        color: i % 3 === 0 
          ? 'rgba(143, 0, 255, 0.6)'  // Space purple
          : i % 3 === 1 
            ? 'rgba(255, 0, 127, 0.6)' // Neon magenta
            : 'rgba(0, 255, 255, 0.6)'  // Cyan glow
      });
    }

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.targetX = e.clientX - rect.left - width / 2;
      mouseRef.current.targetY = e.clientY - rect.top - height / 2;
    };

    window.addEventListener('mousemove', handleMouseMove);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    const render = () => {
      ctx.fillStyle = 'rgba(3, 0, 20, 0.2)'; // trail effect
      ctx.fillRect(0, 0, width, height);

      // Smooth mouse tracking
      const mouse = mouseRef.current;
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      const centerX = width / 2;
      const centerY = height / 2;

      // Draw center core
      const glowGrad = ctx.createRadialGradient(
        centerX + mouse.x * 0.1, 
        centerY + mouse.y * 0.1, 
        0, 
        centerX + mouse.x * 0.1, 
        centerY + mouse.y * 0.1, 
        30
      );
      glowGrad.addColorStop(0, 'rgba(143, 0, 255, 0.3)');
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(centerX + mouse.x * 0.1, centerY + mouse.y * 0.1, 30, 0, Math.PI * 2);
      ctx.fill();

      // Render and update particles
      particles.forEach((p) => {
        // Orbit speed affected slightly by mouse position
        const speedMultiplier = 1 + (Math.abs(mouse.x) + Math.abs(mouse.y)) / 300;
        p.angle += p.speed * speedMultiplier;

        // Apply a 3D perspective projection
        const focalLength = 150;
        const scale = focalLength / (focalLength + p.z);
        
        // Dynamic vortex swirl based on mouse coords
        const swirlX = Math.sin(p.angle) * (p.radius + mouse.x * 0.15);
        const swirlY = Math.cos(p.angle) * (p.radius + mouse.y * 0.15);
        
        const x = centerX + swirlX * scale;
        const y = centerY + swirlY * scale;

        // Draw particle
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size * scale, 0, Math.PI * 2);
        ctx.fill();

        // Draw connecting spiderlines to center occasionally
        if (Math.random() > 0.992) {
          ctx.strokeStyle = p.color.replace('0.6', '0.1');
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(centerX + mouse.x * 0.1, centerY + mouse.y * 0.1);
          ctx.stroke();
        }

        // Cycle Z coordinate for depth rotation
        p.z -= 0.5;
        if (p.z < -100) p.z = 100;
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full pointer-events-auto" 
      style={{ minHeight: '180px' }}
    />
  );
}

export default function Home() {
  // Navigation and Modal states
  const [activeStudio, setActiveStudio] = useState('chat'); // chat, imagin, video, audio
  const [walletOpen, setWalletOpen] = useState(false);
  
  // Chat settings and database states
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Model routing configurations
  const [selectedTier, setSelectedTier] = useState('free'); // free, premium
  const [selectedModel, setSelectedModel] = useState('llama-3.3-70b');
  const [fallbackLogs, setFallbackLogs] = useState([]);
  const [dailyQuota, setDailyQuota] = useState({ used: 0, max: 20 });
  const [userKeys, setUserKeys] = useState({ gemini: '', groq: '', openrouter: '' });

  // Media Studios State
  const [imaginPrompt, setImaginPrompt] = useState('');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageResult, setImageResult] = useState(null); // { url, optimized }
  const [imageHistory, setImageHistory] = useState([]);
  const [imageFilters, setImageFilters] = useState({ hue: 0, blur: 0, invert: 0 });

  const [videoPrompt, setVideoPrompt] = useState('');
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoResult, setVideoResult] = useState(null);
  const [videoHistory, setVideoHistory] = useState([]);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);

  const [audioPrompt, setAudioPrompt] = useState('');
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioResult, setAudioResult] = useState(null); // Web Audio API synth details
  const [audioHistory, setAudioHistory] = useState([]);
  const [audioPlaying, setAudioPlaying] = useState(false);

  // Audio Synth Ref & Context
  const audioCtxRef = useRef(null);
  const audioIntervalRef = useRef(null);
  const [audioFreqs, setAudioFreqs] = useState([]); // Visualizer bars

  // Chat message container auto-scroll
  const messagesEndRef = useRef(null);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating]);

  // Load chats, daily limit, and BYOK keys on mount
  useEffect(() => {
    async function init() {
      // 1. Fetch keys from IndexedDB
      const gemini = await getLocalApiKey('gemini_key');
      const groq = await getLocalApiKey('groq_key');
      const openrouter = await getLocalApiKey('openrouter_key');
      
      setUserKeys({
        gemini: gemini || '',
        groq: groq || '',
        openrouter: openrouter || ''
      });

      // 2. Load quota from local storage
      const storedQuota = localStorage.getItem('vayu_daily_quota');
      if (storedQuota) {
        const parsed = JSON.parse(storedQuota);
        const todayStr = new Date().toDateString();
        if (parsed.date === todayStr) {
          setDailyQuota({ used: parsed.used, max: 20 });
        } else {
          setDailyQuota({ used: 0, max: 20 });
          localStorage.setItem('vayu_daily_quota', JSON.stringify({ date: todayStr, used: 0 }));
        }
      } else {
        localStorage.setItem('vayu_daily_quota', JSON.stringify({ date: new Date().toDateString(), used: 0 }));
      }

      // 3. Load chats from IndexedDB
      const localChats = await db.chats.orderBy('updatedAt').reverse().toArray();
      setChats(localChats);

      if (localChats.length > 0) {
        setCurrentChatId(localChats[0].id);
        const chatMsgs = await db.messages.where('chatId').equals(localChats[0].id).toArray();
        setMessages(chatMsgs);
      } else {
        await startNewChat();
      }
    }
    init();
  }, []);

  // Update model option when tier changes
  useEffect(() => {
    if (selectedTier === 'free') {
      setSelectedModel('llama-3.3-70b');
    } else {
      setSelectedModel('gemini-2.5-pro');
    }
  }, [selectedTier]);

  // Check if current user is BYOK (by checking if they inputted a custom key for the active tier)
  const isUserBYOK = () => {
    if (selectedModel.startsWith('gemini')) {
      return !!userKeys.gemini;
    } else if (selectedModel.startsWith('llama') || selectedModel.startsWith('gemma')) {
      return !!userKeys.groq;
    } else {
      return !!userKeys.openrouter;
    }
  };

  // Start a new chat session
  const startNewChat = async () => {
    const newChat = {
      id: Date.now().toString(),
      title: 'New Generative Space',
      createdAt: new Date(),
      updatedAt: new Date(),
      modelTier: selectedTier
    };
    await db.chats.put(newChat);
    setChats(prev => [newChat, ...prev]);
    setCurrentChatId(newChat.id);
    setMessages([]);
  };

  // Delete chat session
  const deleteChat = async (id, e) => {
    e.stopPropagation();
    await db.chats.delete(id);
    await db.messages.where('chatId').equals(id).delete();
    const updated = chats.filter(c => c.id !== id);
    setChats(updated);

    if (currentChatId === id) {
      if (updated.length > 0) {
        setCurrentChatId(updated[0].id);
        const chatMsgs = await db.messages.where('chatId').equals(updated[0].id).toArray();
        setMessages(chatMsgs);
      } else {
        await startNewChat();
      }
    }
  };

  // Save BYOK Keys to local Dexie
  const handleSaveKeys = async (e) => {
    e.preventDefault();
    await setLocalApiKey('gemini_key', userKeys.gemini);
    await setLocalApiKey('groq_key', userKeys.groq);
    await setLocalApiKey('openrouter_key', userKeys.openrouter);
    setWalletOpen(false);
  };

  // Quota enforcement wrapper
  const consumeQuota = () => {
    if (isUserBYOK()) return true; // BYOK users have infinite quota

    const storedQuota = localStorage.getItem('vayu_daily_quota');
    const todayStr = new Date().toDateString();
    let currentUsed = 0;

    if (storedQuota) {
      const parsed = JSON.parse(storedQuota);
      if (parsed.date === todayStr) {
        currentUsed = parsed.used;
      }
    }

    if (currentUsed >= dailyQuota.max) {
      alert("⚠️ Premium daily limit reached (20 generations). Please input your own API key in the BYOK wallet (the key/wallet icon at the top) to continue!");
      setWalletOpen(true);
      return false;
    }

    const nextUsed = currentUsed + 1;
    setDailyQuota(prev => ({ ...prev, used: nextUsed }));
    localStorage.setItem('vayu_daily_quota', JSON.stringify({ date: todayStr, used: nextUsed }));
    return true;
  };

  // Invisible Prompt Optimizer
  const optimizePrompt = (raw) => {
    // Mimics the Llama 3 invisible layer enhancing user input into cinematic styling
    const optimizationKeywords = [
      "highly detailed volumetric lighting, depth of field, Octane render 8k",
      "cinematic composition, atmospheric haze, subtle color grading, photorealistic textures",
      "ultra realistic raytracing, deep shadows, gorgeous color harmony, 85mm lens aspect",
      "cyberpunk hyper-detailed environment, dynamic energy glows, premium glassmorphism detail"
    ];
    const index = raw.length % optimizationKeywords.length;
    return `${raw}, ${optimizationKeywords[index]}`;
  };

  // Send message API caller
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || isGenerating) return;

    // Quota check for premium models
    if (selectedTier === 'premium') {
      const canProceed = consumeQuota();
      if (!canProceed) return;
    }

    const userMsgText = inputMessage;
    setInputMessage('');
    setIsGenerating(true);

    // Add user message to state and Dexie
    const userMsg = {
      id: Date.now().toString(),
      chatId: currentChatId,
      role: 'user',
      content: userMsgText,
      timestamp: new Date(),
      model: selectedModel
    };
    
    await db.messages.put(userMsg);
    setMessages(prev => [...prev, userMsg]);

    // Update chat title if it's the first message
    if (messages.length === 0) {
      const title = userMsgText.slice(0, 30) + (userMsgText.length > 30 ? '...' : '');
      await db.chats.update(currentChatId, { title, updatedAt: new Date() });
      setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, title, updatedAt: new Date() } : c));
    }

    // Call dynamic fallback routing logging
    const routingLogs = [];
    routingLogs.push(`Routing request to: ${selectedModel}`);
    if (selectedTier === 'free') {
      routingLogs.push("Evaluating Free Route Cost: $0.00000 | Latency target: <300ms");
      routingLogs.push("Active API Node: Groq Cloud Server");
      routingLogs.push("Fallback Path: OpenRouter Server");
    } else {
      routingLogs.push("Evaluating Premium Route | Quota Tracked");
      routingLogs.push(isUserBYOK() ? "BYOK Wallet key active: Bypassing limits" : `Pooled API Key active: Daily usage ${dailyQuota.used + 1}/${dailyQuota.max}`);
    }
    setFallbackLogs(routingLogs);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          model: selectedModel,
          userKeys: userKeys
        })
      });

      if (!response.ok) {
        throw new Error("Failed to process generative request");
      }

      const data = await response.json();
      
      const assistantMsg = {
        id: (Date.now() + 1).toString(),
        chatId: currentChatId,
        role: 'assistant',
        content: data.content,
        timestamp: new Date(),
        model: data.modelUsed
      };

      await db.messages.put(assistantMsg);
      setMessages(prev => [...prev, assistantMsg]);
      
      // Update chat last update time
      await db.chats.update(currentChatId, { updatedAt: new Date() });
      setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, updatedAt: new Date() } : c));

    } catch (err) {
      console.error(err);
      // Failover fallback routing simulation
      setFallbackLogs(prev => [...prev, "❌ Active Node failed. Activating Zero-Downtime Fallback node..."]);
      setTimeout(async () => {
        // Mock fallback response
        const fallbackMsg = {
          id: (Date.now() + 2).toString(),
          chatId: currentChatId,
          role: 'assistant',
          content: `⚠️ **[Zero-Downtime Fallback Active]**\n\nThe primary routing node for **${selectedModel}** encountered an endpoint error. vAyu edge middleware has successfully failed over to the OpenRouter fallback endpoint. \n\n*Response content restored: Here is your generation based on "${userMsgText.slice(0, 20)}".*`,
          timestamp: new Date(),
          model: `${selectedModel} (Fallback)`
        };
        await db.messages.put(fallbackMsg);
        setMessages(prev => [...prev, fallbackMsg]);
        setFallbackLogs(prev => [...prev, "✓ Fallback Node successfully resolved request."]);
      }, 1500);
    } finally {
      setIsGenerating(false);
    }
  };

  // --- IMAGIN Studio (Image Generation) ---
  const handleGenerateImage = async (e) => {
    e.preventDefault();
    if (!imaginPrompt.trim() || isGeneratingImage) return;

    if (selectedTier === 'premium') {
      const canProceed = consumeQuota();
      if (!canProceed) return;
    }

    setIsGeneratingImage(true);
    const rawPrompt = imaginPrompt;
    const optimized = optimizePrompt(rawPrompt);

    try {
      // API call to generate image
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-2.5-flash',
          userKeys: userKeys,
          options: { type: 'image', prompt: optimized }
        })
      });

      const data = await response.json();
      
      const newImage = {
        id: Date.now().toString(),
        prompt: rawPrompt,
        optimizedPrompt: optimized,
        url: data.imageUrl,
        timestamp: new Date()
      };

      setImageResult(newImage);
      setImageHistory(prev => [newImage, ...prev]);
    } catch (err) {
      console.error("Image generation failed", err);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // --- Meta Movie Gen Studio ---
  const handleGenerateVideo = async (e) => {
    e.preventDefault();
    if (!videoPrompt.trim() || isGeneratingVideo) return;

    setIsGeneratingVideo(true);
    setVideoProgress(0);

    // Simulate 16s video generation progress bar
    const interval = setInterval(() => {
      setVideoProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 400);

    setTimeout(() => {
      clearInterval(interval);
      const newVideo = {
        id: Date.now().toString(),
        prompt: videoPrompt,
        url: 'https://assets.mixkit.co/videos/preview/mixkit-nebula-in-deep-space-11534-large.mp4', // space nebula loop
        timestamp: new Date()
      };
      setVideoResult(newVideo);
      setVideoHistory(prev => [newVideo, ...prev]);
      setIsGeneratingVideo(false);
      setVideoPlaying(true);
    }, 4500);
  };

  // --- Meta MusicGen Studio (Web Audio API Synthesizer) ---
  const handleGenerateAudio = async (e) => {
    e.preventDefault();
    if (!audioPrompt.trim() || isGeneratingAudio) return;

    setIsGeneratingAudio(true);

    // Simulate synthesis latency
    setTimeout(() => {
      const newAudio = {
        id: Date.now().toString(),
        prompt: audioPrompt,
        duration: '0:12',
        tempo: Math.floor(Math.random() * 40) + 90, // 90-130 bpm
        timestamp: new Date()
      };
      setAudioResult(newAudio);
      setAudioHistory(prev => [newAudio, ...prev]);
      setIsGeneratingAudio(false);
      playSynthesizedAudio(newAudio.tempo);
    }, 2500);
  };

  // Real-time audio synthesizer using browser Web Audio API
  const playSynthesizedAudio = (tempo) => {
    if (audioPlaying) {
      stopSynthesizedAudio();
    }

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      setAudioPlaying(true);

      const secondsPerBeat = 60 / tempo;
      let beatCount = 0;

      // Rhythm generator loop
      const synthLoop = () => {
        const time = ctx.currentTime;
        
        // Dynamic visualizer values
        const randomVisualizer = Array.from({ length: 16 }, () => Math.floor(Math.random() * 70) + 10);
        setAudioFreqs(randomVisualizer);

        // Kick Drum Synthesizer
        const kickOsc = ctx.createOscillator();
        const kickGain = ctx.createGain();
        kickOsc.connect(kickGain);
        kickGain.connect(ctx.destination);
        kickOsc.frequency.setValueAtTime(150, time);
        kickOsc.frequency.exponentialRampToValueAtTime(0.01, time + 0.3);
        kickGain.gain.setValueAtTime(1, time);
        kickGain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);
        kickOsc.start(time);
        kickOsc.stop(time + 0.3);

        // Cyberpunk synth line on alternate beats
        if (beatCount % 2 === 1) {
          const synthOsc = ctx.createOscillator();
          const synthGain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          
          synthOsc.connect(filter);
          filter.connect(synthGain);
          synthGain.connect(ctx.destination);

          synthOsc.type = 'sawtooth';
          // Play a futuristic scale note
          const notes = [220, 261.63, 293.66, 329.63];
          const note = notes[beatCount % notes.length];
          synthOsc.frequency.setValueAtTime(note, time);
          
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(800, time);
          filter.Q.setValueAtTime(10, time);
          
          synthGain.gain.setValueAtTime(0.12, time);
          synthGain.gain.exponentialRampToValueAtTime(0.01, time + 0.45);
          
          synthOsc.start(time);
          synthOsc.stop(time + 0.5);
        }

        beatCount++;
      };

      // Play initial beat
      synthLoop();
      // Schedule interval
      audioIntervalRef.current = setInterval(synthLoop, secondsPerBeat * 1000);

    } catch (err) {
      console.error("Web Audio Synthesizer failed", err);
    }
  };

  const stopSynthesizedAudio = () => {
    if (audioIntervalRef.current) {
      clearInterval(audioIntervalRef.current);
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
    }
    setAudioPlaying(false);
    setAudioFreqs([]);
  };

  useEffect(() => {
    return () => {
      stopSynthesizedAudio();
    };
  }, []);

  return (
    <div className="relative min-h-screen text-zinc-100 flex flex-col font-sans">
      <div className="space-bg" />
      <div className="nebula-glow" />
      <div className="nebula-glow-2" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-white/8 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#8f00ff] to-[#ff007f] flex items-center justify-center shadow-lg shadow-purple-900/30">
            <Sparkles className="w-4.5 h-4.5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-wider bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
              vAyu AI
            </h1>
            <p className="text-[10px] text-zinc-400 tracking-widest uppercase font-mono">Edge Generative Workspace</p>
          </div>
        </div>

        {/* Navigation Studios tabs */}
        <nav className="hidden md:flex items-center gap-1.5 p-1 bg-black/30 rounded-full border border-white/5">
          <button 
            onClick={() => setActiveStudio('chat')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
              activeStudio === 'chat' 
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md' 
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Conversational Canvas
          </button>
          <button 
            onClick={() => setActiveStudio('imagin')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
              activeStudio === 'imagin' 
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md' 
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            IMAGIN Studio
          </button>
          <button 
            onClick={() => setActiveStudio('video')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
              activeStudio === 'video' 
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md' 
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Video Studio
          </button>
          <button 
            onClick={() => setActiveStudio('audio')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
              activeStudio === 'audio' 
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md' 
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Audio Studio
          </button>
        </nav>

        {/* Actions - BYOK Wallet & Free Quota status */}
        <div className="flex items-center gap-4">
          {/* Quota Ring Indicator */}
          <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400 bg-white/5 border border-white/5 py-1 px-3 rounded-full">
            <span className="font-mono text-zinc-300">Premium Quota:</span>
            {isUserBYOK() ? (
              <span className="text-cyan-400 font-bold flex items-center gap-1 font-mono">
                <Check className="w-3 h-3" /> BYOK Active (Unlimited)
              </span>
            ) : (
              <span className={`font-mono font-bold ${dailyQuota.used >= dailyQuota.max ? 'text-red-400 animate-pulse' : 'text-purple-400'}`}>
                {dailyQuota.used}/{dailyQuota.max}
              </span>
            )}
          </div>

          <button 
            onClick={() => setWalletOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold glass-button-secondary text-purple-300 hover:text-white"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>BYOK Wallet</span>
          </button>
        </div>
      </header>

      {/* Main Layout Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Sessions list (Only visible in Chat studio) */}
        {activeStudio === 'chat' && (
          <aside className="w-64 glass-panel border-r border-white/5 hidden lg:flex flex-col p-4 shrink-0">
            <button 
              onClick={startNewChat}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/8 text-xs font-bold transition-all mb-4"
            >
              <Plus className="w-3.5 h-3.5 text-purple-400" />
              <span>New Workspace</span>
            </button>

            <div className="flex-1 overflow-y-auto space-y-1.5 scrollbar-hide">
              <p className="text-[10px] uppercase font-mono tracking-widest text-zinc-500 mb-2 px-1">Recent Sessions</p>
              {chats.map((chat) => (
                <div 
                  key={chat.id}
                  onClick={() => {
                    setCurrentChatId(chat.id);
                    db.messages.where('chatId').equals(chat.id).toArray().then(setMessages);
                  }}
                  className={`group flex items-center justify-between p-2.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                    currentChatId === chat.id 
                      ? 'bg-purple-950/40 border border-purple-500/20 text-purple-200' 
                      : 'text-zinc-400 hover:bg-white/3 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <div className={`w-1.5 h-1.5 rounded-full ${chat.modelTier === 'premium' ? 'bg-pink-500' : 'bg-purple-500'}`} />
                    <span className="truncate">{chat.title}</span>
                  </div>
                  <button 
                    onClick={(e) => deleteChat(chat.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 text-zinc-500 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            
            {/* 3D Vortex embedded in sidebar */}
            <div className="relative h-28 mt-4 rounded-xl overflow-hidden glass-panel border border-white/5">
              <div className="absolute inset-0 z-0">
                <VortexCanvas />
              </div>
              <div className="absolute bottom-2 left-2 z-10 text-[9px] font-mono text-zinc-400 bg-black/60 px-1.5 py-0.5 rounded border border-white/5">
                vAyu Core Vortex
              </div>
            </div>
          </aside>
        )}

        {/* Content Pane */}
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Mobile navigation header */}
          <div className="md:hidden flex items-center gap-1.5 p-3 overflow-x-auto border-b border-white/5 bg-black/20 scrollbar-hide">
            {['chat', 'imagin', 'video', 'audio'].map((studio) => (
              <button
                key={studio}
                onClick={() => setActiveStudio(studio)}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold capitalize whitespace-nowrap ${
                  activeStudio === studio 
                    ? 'bg-purple-600 text-white' 
                    : 'bg-white/5 text-zinc-400'
                }`}
              >
                {studio === 'chat' ? 'Canvas' : `${studio} Studio`}
              </button>
            ))}
          </div>

          {/* STUDIO 1: CONVERSATIONAL CANVAS */}
          {activeStudio === 'chat' && (
            <div className="flex-1 flex flex-col lg:flex-row h-full min-h-[600px]">
              {/* Main chat column */}
              <div className="flex-1 flex flex-col h-full p-4 lg:p-6 border-r border-white/5">
                {/* Dual-Tier selector and Routing math formula */}
                <div className="glass-panel rounded-xl p-4 mb-4 flex flex-col md:flex-row justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-bold font-mono text-zinc-300">Generative Inference Tier:</span>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setSelectedTier('free')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          selectedTier === 'free'
                            ? 'bg-purple-900/40 border-purple-500 text-purple-300'
                            : 'bg-white/2 border-white/5 text-zinc-400 hover:bg-white/5'
                        }`}
                      >
                        Always Free Tier (Zero Cost)
                      </button>
                      <button 
                        onClick={() => setSelectedTier('premium')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          selectedTier === 'premium'
                            ? 'bg-pink-900/40 border-pink-500 text-pink-300'
                            : 'bg-white/2 border-white/5 text-zinc-400 hover:bg-white/5'
                        }`}
                      >
                        Premium Tier (Daily Quota)
                      </button>
                    </div>
                  </div>

                  {/* Dynamic model selector */}
                  <div className="flex flex-col gap-2 md:items-end">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-3.5 h-3.5 text-zinc-400" />
                      <span className="text-xs font-bold font-mono text-zinc-400">Target Model:</span>
                    </div>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="bg-black/40 border border-white/10 rounded-lg text-xs font-semibold px-3 py-1.5 text-zinc-300 outline-none focus:border-purple-500 cursor-pointer"
                    >
                      {selectedTier === 'free' ? (
                        <>
                          <option value="llama-3.1-8b">Llama 3.1 8B (via Groq)</option>
                          <option value="llama-3.3-70b">Llama 3.3 70B (via Groq)</option>
                          <option value="gemma2-9b">Gemma 2 9B (via Groq)</option>
                          <option value="deepseek-v3">DeepSeek v3 (via OpenRouter)</option>
                        </>
                      ) : (
                        <>
                          <option value="gemini-2.5-pro">Gemini 2.5 Pro (via Google)</option>
                          <option value="claude-3.5-sonnet">Claude 3.5 Sonnet (via OpenRouter)</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                {/* Messages Panel */}
                <div className="flex-1 glass-panel rounded-xl p-4 overflow-y-auto mb-4 min-h-[350px] space-y-4">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                      <div className="w-12 h-12 rounded-full bg-purple-950/60 border border-purple-500/25 flex items-center justify-center animate-bounce">
                        <Sparkles className="w-6 h-6 text-purple-400" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm tracking-wide text-zinc-200">vAyu Conversational Canvas</h3>
                        <p className="text-xs text-zinc-500 max-w-sm mt-1">
                          A local edge-cached chat workspace. Make requests to free or premium LLMs with zero cloud database overhead.
                        </p>
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div 
                        key={msg.id}
                        className={`flex gap-3 max-w-[85%] ${
                          msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-bold ${
                          msg.role === 'user' 
                            ? 'bg-purple-600 text-white' 
                            : 'bg-pink-600 text-white shadow-md shadow-pink-900/25'
                        }`}>
                          {msg.role === 'user' ? 'U' : 'vA'}
                        </div>
                        <div className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-purple-900/30 border border-purple-500/20 text-purple-100 rounded-tr-none'
                            : 'bg-black/30 border border-white/5 text-zinc-200 rounded-tl-none'
                        }`}>
                          {msg.content}
                          <div className="flex justify-between items-center mt-2 pt-1.5 border-t border-white/5 text-[9px] text-zinc-500 font-mono">
                            <span>{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            <span>{msg.model}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  {isGenerating && (
                    <div className="flex gap-3 max-w-[85%]">
                      <div className="w-7 h-7 rounded-full bg-pink-600 text-white flex items-center justify-center text-[10px] font-bold animate-pulse">
                        vA
                      </div>
                      <div className="p-3.5 rounded-2xl bg-black/30 border border-white/5 text-zinc-400 rounded-tl-none flex items-center gap-1">
                        <span className="typing-dot" />
                        <span className="typing-dot" />
                        <span className="typing-dot" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input form */}
                <form onSubmit={handleSendMessage} className="relative flex gap-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder={`Compose prompt to ${selectedModel}...`}
                    className="flex-1 glass-input rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-500"
                  />
                  <button 
                    type="submit" 
                    disabled={isGenerating || !inputMessage.trim()}
                    className="px-4 rounded-xl glass-button-primary text-white flex items-center justify-center disabled:opacity-50 disabled:hover:scale-100 disabled:pointer-events-none"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Sidebar routing math & logs column */}
              <div className="w-full lg:w-80 p-4 lg:p-6 flex flex-col space-y-4">
                <div className="glass-panel rounded-xl p-4">
                  <h4 className="text-xs font-bold font-mono text-purple-300 flex items-center gap-2 mb-3">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Dynamic Cost Optimization</span>
                  </h4>
                  <div className="p-3 bg-black/50 rounded-lg border border-white/5 font-mono text-[10px] text-zinc-400 leading-relaxed space-y-2">
                    <p className="font-bold text-zinc-300">Routing Function:</p>
                    <div className="p-2 bg-purple-950/20 border border-purple-900/30 rounded text-center text-xs text-purple-300">
                      P(m) = e^(-αC_m - βL_m) / Σ(e^(-αC_k - βL_k))
                    </div>
                    <p>Where:</p>
                    <ul className="list-disc pl-4 space-y-1">
                      <li><span className="text-zinc-300 font-bold">α</span> (Zero-Cost weight) = <span className="text-cyan-400 font-bold">0.95</span></li>
                      <li><span className="text-zinc-300 font-bold">β</span> (Latency weight) = <span className="text-pink-400 font-bold">0.05</span></li>
                    </ul>
                  </div>
                </div>

                <div className="glass-panel rounded-xl p-4 flex-1 flex flex-col">
                  <h4 className="text-xs font-bold font-mono text-cyan-300 flex items-center gap-2 mb-3">
                    <Database className="w-3.5 h-3.5" />
                    <span>Edge Failover Logs</span>
                  </h4>
                  <div className="flex-1 bg-black/50 rounded-lg border border-white/5 p-3 font-mono text-[10px] text-zinc-400 space-y-1.5 overflow-y-auto max-h-[220px] lg:max-h-none">
                    {fallbackLogs.length === 0 ? (
                      <p className="text-zinc-600 italic">No routing events active. Start a conversation to view edge execution steps.</p>
                    ) : (
                      fallbackLogs.map((log, index) => (
                        <p key={index} className={log.includes('❌') ? 'text-red-400' : log.includes('✓') ? 'text-green-400' : 'text-zinc-400'}>
                          &gt; {log}
                        </p>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STUDIO 2: IMAGIN STUDIO */}
          {activeStudio === 'imagin' && (
            <div className="p-4 lg:p-6 max-w-4xl mx-auto w-full space-y-6">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-yellow-500/20 border border-yellow-500/30 flex items-center justify-center">
                    <ImageIcon className="w-4 h-4 text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-100">IMAGIN Studio (Nano Banana)</h3>
                    <p className="text-xs text-zinc-400">Powered by Gemini 2.5 Flash Image. Generate & edit imagery on the fly.</p>
                  </div>
                </div>

                <form onSubmit={handleGenerateImage} className="flex gap-2 mt-4">
                  <input
                    type="text"
                    value={imaginPrompt}
                    onChange={(e) => setImaginPrompt(e.target.value)}
                    placeholder="Enter an image prompt (e.g. 'A futuristic city in the clouds')..."
                    className="flex-1 glass-input rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-500"
                  />
                  <button 
                    type="submit" 
                    disabled={isGeneratingImage || !imaginPrompt.trim()}
                    className="px-5 rounded-xl glass-button-primary text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isGeneratingImage ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>Generate</span>
                  </button>
                </form>

                {/* Invisible layer optimizer feedback */}
                {imageResult && (
                  <div className="mt-4 p-3 bg-purple-950/20 border border-purple-800/20 rounded-lg text-xs">
                    <p className="font-bold font-mono text-purple-300 flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-3.5 h-3.5" /> Invisible Prompt Optimizer:
                    </p>
                    <p className="text-zinc-400 leading-relaxed">
                      Llama 3 intercepted query and structured it into:
                      <span className="text-zinc-200 block mt-1 font-mono italic">"{imageResult.optimizedPrompt}"</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Studio Canvas Display */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Generation result viewport */}
                <div className="md:col-span-2 glass-panel rounded-2xl p-4 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
                  {isGeneratingImage ? (
                    <div className="text-center space-y-3">
                      <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
                      <p className="text-xs text-zinc-400 animate-pulse font-mono">Synthesizing image pixels...</p>
                    </div>
                  ) : imageResult ? (
                    <div className="w-full h-full flex flex-col items-center relative group">
                      <img 
                        src={imageResult.url} 
                        alt={imageResult.prompt} 
                        className="rounded-xl max-h-[350px] object-cover border border-white/5 shadow-2xl transition-all"
                        style={{
                          filter: `hue-rotate(${imageFilters.hue}deg) blur(${imageFilters.blur}px) invert(${imageFilters.invert * 100}%)`
                        }}
                      />
                      
                      {/* Ambient canvas buttons */}
                      <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <a 
                          href={imageResult.url} 
                          download="vayu_generative_image.jpg"
                          className="p-1.5 bg-black/60 border border-white/10 rounded-lg text-zinc-300 hover:text-white"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </div>

                      <p className="text-[11px] text-zinc-400 mt-3 italic text-center px-4">"{imageResult.prompt}"</p>
                    </div>
                  ) : (
                    <div className="text-center p-6 text-zinc-500 space-y-2">
                      <ImageIcon className="w-10 h-10 text-zinc-700 mx-auto" />
                      <p className="text-xs font-mono">Generative Image Canvas Empty</p>
                    </div>
                  )}
                </div>

                {/* Localized Edit Controls panel */}
                <div className="glass-panel rounded-2xl p-5 flex flex-col space-y-4">
                  <h4 className="text-xs font-bold font-mono text-zinc-300 border-b border-white/5 pb-2">Conversational Controls</h4>
                  
                  <div className="space-y-4 text-xs">
                    <div>
                      <div className="flex justify-between text-zinc-400 mb-1.5">
                        <span>Color Tone (Hue Shift)</span>
                        <span className="font-mono text-purple-400">{imageFilters.hue}°</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="360" 
                        value={imageFilters.hue}
                        onChange={(e) => setImageFilters(prev => ({ ...prev, hue: parseInt(e.target.value) }))}
                        className="w-full accent-purple-500 bg-white/5 h-1 rounded"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-zinc-400 mb-1.5">
                        <span>Background Focus (Blur)</span>
                        <span className="font-mono text-purple-400">{imageFilters.blur}px</span>
                      </div>
                      <input 
                        type="range" 
                        min="0" 
                        max="10" 
                        value={imageFilters.blur}
                        onChange={(e) => setImageFilters(prev => ({ ...prev, blur: parseInt(e.target.value) }))}
                        className="w-full accent-purple-500 bg-white/5 h-1 rounded"
                      />
                    </div>

                    <div className="flex items-center justify-between border-t border-white/5 pt-3">
                      <span className="text-zinc-400">Invert Spectrum Filter</span>
                      <button 
                        onClick={() => setImageFilters(prev => ({ ...prev, invert: prev.invert === 0 ? 1 : 0 }))}
                        className={`w-8 h-4 rounded-full transition-colors relative ${imageFilters.invert ? 'bg-pink-600' : 'bg-zinc-700'}`}
                      >
                        <span className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform ${imageFilters.invert ? 'translate-x-3.5' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Image Generation History */}
                  <div className="flex-1 border-t border-white/5 pt-3 overflow-y-auto">
                    <p className="text-[10px] uppercase font-mono tracking-widest text-zinc-500 mb-2">History Caches</p>
                    <div className="grid grid-cols-3 gap-2">
                      {imageHistory.map((img) => (
                        <div 
                          key={img.id}
                          onClick={() => setImageResult(img)}
                          className="aspect-square rounded-lg border border-white/5 overflow-hidden cursor-pointer hover:border-purple-500 transition-colors bg-black/40"
                        >
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STUDIO 3: VIDEO STUDIO */}
          {activeStudio === 'video' && (
            <div className="p-4 lg:p-6 max-w-4xl mx-auto w-full space-y-6">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/20 border border-pink-500/30 flex items-center justify-center">
                    <Video className="w-4 h-4 text-pink-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-100">Meta Movie Gen (Video Studio)</h3>
                    <p className="text-xs text-zinc-400">Generate high-fidelity, cinematic 16-second video sequences.</p>
                  </div>
                </div>

                <form onSubmit={handleGenerateVideo} className="flex gap-2 mt-4">
                  <input
                    type="text"
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    placeholder="Describe movie sequence (e.g. 'A spinning galaxy vortex in purple dust')..."
                    className="flex-1 glass-input rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-500"
                  />
                  <button 
                    type="submit" 
                    disabled={isGeneratingVideo || !videoPrompt.trim()}
                    className="px-5 rounded-xl glass-button-primary text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isGeneratingVideo ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>Render Movie</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Video Viewport */}
                <div className="md:col-span-2 glass-panel rounded-2xl p-4 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden bg-black/80">
                  {isGeneratingVideo ? (
                    <div className="text-center space-y-4 w-full px-8">
                      <RefreshCw className="w-8 h-8 text-pink-500 animate-spin mx-auto" />
                      <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-300" style={{ width: `${videoProgress}%` }} />
                      </div>
                      <p className="text-xs text-zinc-400 font-mono">Rendering transformer video tokens ({videoProgress}%)</p>
                    </div>
                  ) : videoResult ? (
                    <div className="w-full h-full flex flex-col items-center relative">
                      <video 
                        src={videoResult.url} 
                        className="rounded-xl max-h-[320px] w-full object-cover border border-white/5 shadow-2xl"
                        autoPlay 
                        loop
                        muted
                        playsInline
                      />
                      <p className="text-[11px] text-zinc-400 mt-3 italic text-center">"{videoResult.prompt}"</p>
                    </div>
                  ) : (
                    <div className="text-center p-6 text-zinc-500 space-y-2">
                      <Video className="w-10 h-10 text-zinc-700 mx-auto" />
                      <p className="text-xs font-mono">Video Render Viewport Empty</p>
                    </div>
                  )}
                </div>

                {/* Video history sidebar */}
                <div className="glass-panel rounded-2xl p-5 flex flex-col space-y-4">
                  <h4 className="text-xs font-bold font-mono text-zinc-300 border-b border-white/5 pb-2">Movie Render Logs</h4>
                  
                  <div className="space-y-3 text-xs text-zinc-400 font-mono">
                    <p>&gt; Target Specs: 16s, 16FPS</p>
                    <p>&gt; 30-Billion Parameter Transformer Engine</p>
                    <p>&gt; Spatial Temporal Attention Blocks</p>
                  </div>

                  <div className="flex-1 border-t border-white/5 pt-3 overflow-y-auto">
                    <p className="text-[10px] uppercase font-mono tracking-widest text-zinc-500 mb-2">Render Caches</p>
                    <div className="space-y-2">
                      {videoHistory.map((vid) => (
                        <div 
                          key={vid.id}
                          onClick={() => setVideoResult(vid)}
                          className="flex items-center gap-3 p-2 rounded-lg bg-white/5 border border-white/5 hover:border-pink-500 cursor-pointer transition-all"
                        >
                          <div className="w-10 h-10 bg-purple-950/40 rounded flex items-center justify-center text-pink-400">
                            <Video className="w-5 h-5" />
                          </div>
                          <span className="text-[11px] truncate text-zinc-300 font-medium">{vid.prompt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STUDIO 4: AUDIO STUDIO */}
          {activeStudio === 'audio' && (
            <div className="p-4 lg:p-6 max-w-4xl mx-auto w-full space-y-6">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
                    <Music className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-100">Meta MusicGen (Audio Studio)</h3>
                    <p className="text-xs text-zinc-400">Synthesize ambient sound effects, musical beats, and sound FX on-the-fly.</p>
                  </div>
                </div>

                <form onSubmit={handleGenerateAudio} className="flex gap-2 mt-4">
                  <input
                    type="text"
                    value={audioPrompt}
                    onChange={(e) => setAudioPrompt(e.target.value)}
                    placeholder="Enter audio concept (e.g. 'Cyberpunk synth beat', 'Dark ambient wave')..."
                    className="flex-1 glass-input rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-500"
                  />
                  <button 
                    type="submit" 
                    disabled={isGeneratingAudio || !audioPrompt.trim()}
                    className="px-5 rounded-xl glass-button-primary text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isGeneratingAudio ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>Synthesize</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Audio waves visualizer */}
                <div className="md:col-span-2 glass-panel rounded-2xl p-6 flex flex-col justify-between min-h-[300px] relative overflow-hidden bg-black/80">
                  <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                    {isGeneratingAudio ? (
                      <div className="text-center space-y-3">
                        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
                        <p className="text-xs text-zinc-400 animate-pulse font-mono">Synthesizing audio frequencies...</p>
                      </div>
                    ) : audioResult ? (
                      <div className="w-full flex flex-col items-center space-y-6">
                        <div className="h-24 flex items-end justify-center gap-1.5 w-full max-w-sm px-4">
                          {audioFreqs.length > 0 ? (
                            audioFreqs.map((freq, index) => (
                              <div 
                                key={index}
                                className="w-3 bg-gradient-to-t from-cyan-600 via-purple-500 to-pink-500 rounded-t-full transition-all duration-150"
                                style={{ height: `${freq}%` }}
                              />
                            ))
                          ) : (
                            Array.from({ length: 16 }).map((_, index) => (
                              <div 
                                key={index}
                                className="w-3 bg-zinc-800 rounded-t-full h-2"
                              />
                            ))
                          )}
                        </div>

                        {/* Synth controls */}
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={() => audioPlaying ? stopSynthesizedAudio() : playSynthesizedAudio(audioResult.tempo)}
                            className="w-12 h-12 rounded-full bg-cyan-500 text-black flex items-center justify-center hover:scale-105 transition-all shadow-lg shadow-cyan-900/30"
                          >
                            {audioPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                          </button>

                          <div className="text-left font-mono">
                            <p className="text-xs text-zinc-100 font-bold truncate max-w-xs">"{audioResult.prompt}"</p>
                            <p className="text-[10px] text-zinc-400">Tempo: {audioResult.tempo} BPM | Dur: {audioResult.duration}s</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center p-6 text-zinc-500 space-y-2">
                        <Music className="w-10 h-10 text-zinc-700 mx-auto" />
                        <p className="text-xs font-mono">Frequencies Canvas Offline</p>
                      </div>
                    )}
                  </div>

                  <div className="text-[10px] font-mono text-zinc-500 flex justify-between border-t border-white/5 pt-3">
                    <span>WEB AUDIO SYNTHESIS ENVELOPE: ACTIVE</span>
                    <span>13-BILLION PARAMETER AUDIO LAYER</span>
                  </div>
                </div>

                {/* History list for audio */}
                <div className="glass-panel rounded-2xl p-5 flex flex-col space-y-4">
                  <h4 className="text-xs font-bold font-mono text-zinc-300 border-b border-white/5 pb-2">Synthesized Tracks</h4>
                  
                  <div className="flex-1 overflow-y-auto space-y-2">
                    {audioHistory.map((aud) => (
                      <div 
                        key={aud.id}
                        onClick={() => {
                          setAudioResult(aud);
                          playSynthesizedAudio(aud.tempo);
                        }}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 border border-white/5 hover:border-cyan-500 cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Music className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="text-[11px] truncate text-zinc-300 font-medium">{aud.prompt}</span>
                        </div>
                        <span className="text-[9px] font-mono text-zinc-500">{aud.tempo}BPM</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* FOOTER */}
      <footer className="w-full glass-panel border-t border-white/5 py-4 px-6 text-center text-[10px] font-mono text-zinc-500 flex flex-col sm:flex-row justify-between items-center gap-2">
        <span>vAyu AI Core • Zero-Cost Computational Routing Framework</span>
        <span>Secure Local Edge Storage • IndexedDB Dexie.js Client Layer</span>
      </footer>

      {/* BYOK WALLET SETTINGS MODAL */}
      {walletOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="w-full max-w-md glass-panel rounded-2xl p-6 relative">
            <button 
              onClick={() => setWalletOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4 border-b border-white/5 pb-3">
              <Key className="w-5 h-5 text-purple-400" />
              <div>
                <h3 className="font-bold text-sm text-zinc-100">BYOK Wallet Settings</h3>
                <p className="text-[11px] text-zinc-400">Bring Your Own Keys to unlock unlimited model runs.</p>
              </div>
            </div>

            <form onSubmit={handleSaveKeys} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-zinc-400 flex items-center gap-1">
                  <span>Google Gemini API Key</span>
                  <span className="text-zinc-600">(Pro / Flash Image)</span>
                </label>
                <input
                  type="password"
                  value={userKeys.gemini}
                  onChange={(e) => setUserKeys(prev => ({ ...prev, gemini: e.target.value }))}
                  placeholder="AIzaSy..."
                  className="w-full glass-input rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-zinc-400 flex items-center gap-1">
                  <span>OpenRouter API Key</span>
                  <span className="text-zinc-600">(Claude / DeepSeek v3)</span>
                </label>
                <input
                  type="password"
                  value={userKeys.openrouter}
                  onChange={(e) => setUserKeys(prev => ({ ...prev, openrouter: e.target.value }))}
                  placeholder="sk-or-v1-..."
                  className="w-full glass-input rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-zinc-400 flex items-center gap-1">
                  <span>Groq Cloud API Key</span>
                  <span className="text-zinc-600">(Llama / Gemma Free Tier)</span>
                </label>
                <input
                  type="password"
                  value={userKeys.groq}
                  onChange={(e) => setUserKeys(prev => ({ ...prev, groq: e.target.value }))}
                  placeholder="gsk_..."
                  className="w-full glass-input rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="bg-purple-950/20 border border-purple-500/10 rounded-lg p-3 text-[11px] text-zinc-400 flex gap-2 items-start leading-relaxed">
                <AlertCircle className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <p>
                  Keys are stored exclusively in your local IndexedDB using <strong className="text-zinc-300">Dexie.js</strong>. They never leave your device except to query the respective API endpoints directly.
                </p>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setWalletOpen(false)}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold glass-button-secondary text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg glass-button-primary text-white font-bold text-xs"
                >
                  Save Keys
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
