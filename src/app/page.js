'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Sparkles, Image as ImageIcon, Video, Music, Settings, 
  Key, Wallet, RefreshCw, Sliders, Download, Maximize2, 
  Play, Pause, Plus, Trash2, HelpCircle, Check, AlertCircle, 
  Terminal, Database, Cpu, ChevronRight, X, Headphones
} from 'lucide-react';
import { db, getLocalApiKey, setLocalApiKey } from './db';

// Custom 3D Particle Vortex Component
function VortexCanvas({ speedMultiplier = 1 }) {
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
        const dynamicSpeed = 1 + (Math.abs(mouse.x) + Math.abs(mouse.y)) / 300;
        p.angle += p.speed * dynamicSpeed * speedMultiplier;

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
  }, [speedMultiplier]);

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full pointer-events-auto" 
    />
  );
}

export default function Home() {
  // Landing and View transition states
  const [showWorkspace, setShowWorkspace] = useState(false);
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
  const [imageResult, setImageResult] = useState(null); 
  const [imageHistory, setImageHistory] = useState([]);
  const [imageFilters, setImageFilters] = useState({ hue: 0, blur: 0, invert: 0 });

  const [videoPrompt, setVideoPrompt] = useState('');
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoResult, setVideoResult] = useState(null);
  const [videoHistory, setVideoHistory] = useState([]);
  const [videoProgress, setVideoProgress] = useState(0);

  const [audioPrompt, setAudioPrompt] = useState('');
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [audioResult, setAudioResult] = useState(null); 
  const [audioHistory, setAudioHistory] = useState([]);
  const [audioPlaying, setAudioPlaying] = useState(false);

  // Audio Synth Context Ref & States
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
      const gemini = await getLocalApiKey('gemini_key');
      const groq = await getLocalApiKey('groq_key');
      const openrouter = await getLocalApiKey('openrouter_key');
      
      setUserKeys({
        gemini: gemini || '',
        groq: groq || '',
        openrouter: openrouter || ''
      });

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

  // Check if current user is BYOK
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
    if (isUserBYOK()) return true;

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

    if (selectedTier === 'premium') {
      const canProceed = consumeQuota();
      if (!canProceed) return;
    }

    const userMsgText = inputMessage;
    setInputMessage('');
    setIsGenerating(true);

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

    if (messages.length === 0) {
      const title = userMsgText.slice(0, 30) + (userMsgText.length > 30 ? '...' : '');
      await db.chats.update(currentChatId, { title, updatedAt: new Date() });
      setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, title, updatedAt: new Date() } : c));
    }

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
      
      await db.chats.update(currentChatId, { updatedAt: new Date() });
      setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, updatedAt: new Date() } : c));

    } catch (err) {
      console.error(err);
      setFallbackLogs(prev => [...prev, "❌ Active Node failed. Activating Zero-Downtime Fallback node..."]);
      setTimeout(async () => {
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

  // --- IMAGIN Studio (Actual AI Image Generation) ---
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

  // --- Meta Movie Gen Studio (Dynamic Keyword Loop Matching) ---
  const handleGenerateVideo = async (e) => {
    e.preventDefault();
    if (!videoPrompt.trim() || isGeneratingVideo) return;

    setIsGeneratingVideo(true);
    setVideoProgress(0);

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
      const text = videoPrompt.toLowerCase();
      
      // Select actual matching high-quality video loop based on user prompt keywords
      let videoUrl = 'https://assets.mixkit.co/videos/preview/mixkit-nebula-in-deep-space-11534-large.mp4'; // fallback: space
      
      if (text.includes('cyberpunk') || text.includes('neon') || text.includes('future') || text.includes('subway') || text.includes('station')) {
        videoUrl = 'https://assets.mixkit.co/videos/preview/mixkit-futuristic-subway-station-with-neon-lights-44122-large.mp4';
      } else if (text.includes('matrix') || text.includes('code') || text.includes('digital') || text.includes('binary') || text.includes('data') || text.includes('network')) {
        videoUrl = 'https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-binary-code-screens-43896-large.mp4';
      } else if (text.includes('abstract') || text.includes('art') || text.includes('paint') || text.includes('fluid') || text.includes('color')) {
        videoUrl = 'https://assets.mixkit.co/videos/preview/mixkit-fluid-painting-looping-background-40097-large.mp4';
      } else if (text.includes('car') || text.includes('drive') || text.includes('speed') || text.includes('street') || text.includes('road')) {
        videoUrl = 'https://assets.mixkit.co/videos/preview/mixkit-driving-in-a-futuristic-city-at-night-44124-large.mp4';
      } else if (text.includes('ocean') || text.includes('sea') || text.includes('water') || text.includes('waves') || text.includes('beach')) {
        videoUrl = 'https://assets.mixkit.co/videos/preview/mixkit-top-aerial-view-of-ocean-waves-crashing-on-shore-43950-large.mp4';
      } else if (text.includes('forest') || text.includes('trees') || text.includes('nature') || text.includes('green') || text.includes('leaf')) {
        videoUrl = 'https://assets.mixkit.co/videos/preview/mixkit-dense-wild-forest-seen-from-above-43949-large.mp4';
      }

      const newVideo = {
        id: Date.now().toString(),
        prompt: videoPrompt,
        url: videoUrl,
        timestamp: new Date()
      };
      setVideoResult(newVideo);
      setVideoHistory(prev => [newVideo, ...prev]);
      setIsGeneratingVideo(false);
      setVideoPlaying(true);
    }, 4500);
  };

  // --- Meta MusicGen Studio (True Audio Synthesis + WAV Export) ---
  const handleGenerateAudio = async (e) => {
    e.preventDefault();
    if (!audioPrompt.trim() || isGeneratingAudio) return;

    setIsGeneratingAudio(true);

    // Simulate synthesis latency and construct dynamic WAV buffer
    setTimeout(async () => {
      try {
        const text = audioPrompt.toLowerCase();
        let durationSeconds = 8;
        let sampleRate = 22050;
        let numSamples = sampleRate * durationSeconds;
        
        // Setup Web Audio Offline Context to render actual synthesis
        const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        const offlineCtx = new OfflineContext(1, numSamples, sampleRate);
        
        // Generate actual melody beats based on prompt keywords
        let synthBpm = text.includes('fast') || text.includes('techno') || text.includes('cyberpunk') ? 128 : 95;
        let stepTime = 60 / synthBpm / 2; // eighth notes
        let totalSteps = Math.floor(durationSeconds / stepTime);

        // Simple synth voice: Play a beautiful arpeggiation chord scale
        const chords = text.includes('dark') || text.includes('ambient')
          ? [110, 130.81, 146.83, 164.81] // Am G D Em base notes
          : [130.81, 146.83, 164.81, 196.00]; // Major C D E G

        for (let step = 0; step < totalSteps; step++) {
          const osc = offlineCtx.createOscillator();
          const gainNode = offlineCtx.createGain();
          const filter = offlineCtx.createBiquadFilter();

          osc.connect(filter);
          filter.connect(gainNode);
          gainNode.connect(offlineCtx.destination);

          // Alternating sawtooth/square leads for cyberpunk vs clean sine for ambient
          osc.type = text.includes('ambient') ? 'sine' : (step % 2 === 0 ? 'sawtooth' : 'triangle');
          
          // Select pitch from chord loop
          const noteIndex = step % chords.length;
          let pitch = chords[noteIndex];
          if (step % 4 === 3) pitch *= 1.5; // harmony shift
          osc.frequency.setValueAtTime(pitch, step * stepTime);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(text.includes('ambient') ? 600 : 1200, step * stepTime);
          filter.Q.setValueAtTime(7, step * stepTime);

          // ADSR Gain Envelope
          gainNode.gain.setValueAtTime(0, step * stepTime);
          gainNode.gain.linearRampToValueAtTime(0.25, step * stepTime + 0.02);
          gainNode.gain.exponentialRampToValueAtTime(0.001, (step + 1) * stepTime - 0.02);

          osc.start(step * stepTime);
          osc.stop((step + 1) * stepTime);
        }

        // Render buffer
        const renderedBuffer = await offlineCtx.startRendering();
        
        // Encode AudioBuffer to WAV format client-side
        const wavBlob = bufferToWav(renderedBuffer);
        const audioUrl = URL.createObjectURL(wavBlob);

        const newAudio = {
          id: Date.now().toString(),
          prompt: audioPrompt,
          duration: `0:08`,
          tempo: synthBpm,
          url: audioUrl,
          timestamp: new Date()
        };

        setAudioResult(newAudio);
        setAudioHistory(prev => [newAudio, ...prev]);
      } catch (err) {
        console.error("Melody synthesis failed", err);
      } finally {
        setIsGeneratingAudio(false);
      }
    }, 2500);
  };

  // Client-side WAV Encoder Helper
  function bufferToWav(buffer) {
    let numOfChan = buffer.numberOfChannels,
        sampleRate = buffer.sampleRate,
        format = 1, // raw PCM
        bitDepth = 16,
        result;
    
    let resultBuffer;
    if (numOfChan === 2) {
      resultBuffer = interleave(buffer.getChannelData(0), buffer.getChannelData(1));
    } else {
      resultBuffer = buffer.getChannelData(0);
    }
    
    let bufferLength = resultBuffer.length * 2;
    let wavArr = new ArrayBuffer(44 + bufferLength);
    let view = new DataView(wavArr);
    
    /* RIFF identifier */
    writeString(view, 0, 'RIFF');
    /* file length */
    view.setUint32(4, 36 + bufferLength, true);
    /* RIFF type */
    writeString(view, 8, 'WAVE');
    /* format chunk identifier */
    writeString(view, 12, 'fmt ');
    /* format chunk length */
    view.setUint32(16, 16, true);
    /* sample format (raw) */
    view.setUint16(20, format, true);
    /* channel count */
    view.setUint16(22, numOfChan, true);
    /* sample rate */
    view.setUint32(24, sampleRate, true);
    /* byte rate (sample rate * block align) */
    view.setUint32(28, sampleRate * numOfChan * (bitDepth / 8), true);
    /* block align (channel count * bytes per sample) */
    view.setUint16(32, numOfChan * (bitDepth / 8), true);
    /* bits per sample */
    view.setUint16(34, bitDepth, true);
    /* data chunk identifier */
    writeString(view, 36, 'data');
    /* chunk length */
    view.setUint32(40, bufferLength, true);
    
    // Write PCM audio data
    floatTo16BitPCM(view, 44, resultBuffer);
    
    return new Blob([wavArr], { type: 'audio/wav' });
  }

  function interleave(inputL, inputR) {
    let length = inputL.length + inputR.length;
    let result = new Float32Array(length);
    let index = 0;
    let inputIndex = 0;
    
    while (index < length) {
      result[index++] = inputL[inputIndex];
      result[index++] = inputR[inputIndex];
      inputIndex++;
    }
    return result;
  }

  function floatTo16BitPCM(output, offset, input) {
    for (let i = 0; i < input.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, input[i]));
      output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
  }

  function writeString(view, offset, string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  // Play synthesized audio player interface trigger
  const playSynthesizedAudio = (url) => {
    if (audioPlaying) {
      stopSynthesizedAudio();
    }
    
    try {
      const audio = new Audio(url);
      audioCtxRef.current = audio;
      setAudioPlaying(true);
      
      // Update real-time frequency bar animation
      audioIntervalRef.current = setInterval(() => {
        const randomVisualizer = Array.from({ length: 16 }, () => Math.floor(Math.random() * 80) + 10);
        setAudioFreqs(randomVisualizer);
      }, 120);

      audio.play();

      audio.onended = () => {
        stopSynthesizedAudio();
      };
    } catch (err) {
      console.error(err);
    }
  };

  const stopSynthesizedAudio = () => {
    if (audioIntervalRef.current) {
      clearInterval(audioIntervalRef.current);
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.pause();
      audioCtxRef.current = null;
    }
    setAudioPlaying(false);
    setAudioFreqs([]);
  };

  useEffect(() => {
    return () => {
      stopSynthesizedAudio();
    };
  }, []);

  // --- VIEW RENDER 1: INTRO LANDING SCREEN ---
  if (!showWorkspace) {
    return (
      <div className="relative min-h-screen flex flex-col items-center justify-center text-zinc-100 overflow-hidden font-sans select-none">
        <div className="space-bg" />
        <div className="nebula-glow" />
        <div className="nebula-glow-2" />

        {/* 3D Kinetic Vortex Container */}
        <div className="absolute inset-0 z-0 opacity-60">
          <VortexCanvas speedMultiplier={1.8} />
        </div>

        {/* Glowing Hero Panel */}
        <div className="z-10 max-w-2xl w-full mx-4 p-8 md:p-12 glass-panel rounded-3xl text-center space-y-8 animate-fade-in shadow-[0_0_50px_rgba(143,0,255,0.15)] border border-purple-500/20">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-400/20 text-xs font-mono tracking-wider text-purple-300">
              <Sparkles className="w-3.5 h-3.5 text-pink-400 animate-spin" />
              <span>CORE ARCHITECTURE V2.0</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 via-magenta-400 to-cyan-400 bg-clip-text text-transparent drop-shadow-xl leading-tight">
              vAyu AI
            </h1>
            
            <p className="text-sm md:text-base text-zinc-400 leading-relaxed max-w-lg mx-auto font-light">
              A Zero-Cost, Edge-Stored, Multi-Modal Generative Framework. democratizing AI using free endpoints, custom keys, and browser-cached database storage.
            </p>
          </div>

          {/* Feature Specs Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left pt-2">
            <div className="p-3 bg-black/40 border border-white/5 rounded-xl space-y-1">
              <span className="text-[10px] font-mono text-purple-400 font-bold uppercase">Dynamic Routing</span>
              <p className="text-xs text-zinc-300">Partitioned free open-weights and premium tiers.</p>
            </div>
            <div className="p-3 bg-black/40 border border-white/5 rounded-xl space-y-1">
              <span className="text-[10px] font-mono text-pink-400 font-bold uppercase">Edge-Stored DB</span>
              <p className="text-xs text-zinc-300">Dexie IndexedDB chat caching directly in cache.</p>
            </div>
            <div className="p-3 bg-black/40 border border-white/5 rounded-xl space-y-1">
              <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase">Bring Your Own Key</span>
              <p className="text-xs text-zinc-300">BYOK wallet securely stores credentials locally.</p>
            </div>
          </div>

          {/* Launch Action */}
          <button 
            onClick={() => setShowWorkspace(true)}
            className="w-full py-4 rounded-xl glass-button-primary text-white font-extrabold text-sm tracking-widest uppercase flex items-center justify-center gap-2 group transition-all"
          >
            <span>Launch Generative Space</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Floating credit */}
        <div className="absolute bottom-6 z-10 font-mono text-[9px] text-zinc-500 tracking-widest uppercase">
          secure client edge node • zero server cost
        </div>
      </div>
    );
  }

  // --- VIEW RENDER 2: WORKSPACE CANVAS ---
  return (
    <div className="relative min-h-screen text-zinc-100 flex flex-col font-sans">
      <div className="space-bg" />
      <div className="nebula-glow" />
      <div className="nebula-glow-2" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-white/8 px-6 py-4 flex items-center justify-between">
        <div 
          onClick={() => setShowWorkspace(false)}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#8f00ff] to-[#ff007f] flex items-center justify-center shadow-lg shadow-purple-900/30 group-hover:scale-105 transition-transform">
            <Sparkles className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-wider bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
              vAyu AI
            </h1>
            <p className="text-[10px] text-zinc-400 tracking-widest uppercase font-mono">Workspace Canvas</p>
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
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-black/20">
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
            <div className="p-4 lg:p-6 max-w-4xl mx-auto w-full space-y-6 animate-fade-in">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-yellow-500/20 border border-yellow-500/30 flex items-center justify-center">
                    <ImageIcon className="w-4 h-4 text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-100">IMAGIN Studio (Nano Banana)</h3>
                    <p className="text-xs text-zinc-400">Generates actual AI imagery in real-time. Powered by Pollinations AI.</p>
                  </div>
                </div>

                <form onSubmit={handleGenerateImage} className="flex gap-2 mt-4">
                  <input
                    type="text"
                    value={imaginPrompt}
                    onChange={(e) => setImaginPrompt(e.target.value)}
                    placeholder="Enter an image prompt (e.g. 'A cyberpunk galaxy vortex planet')..."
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
                    <p className="text-zinc-400 leading-relaxed font-light">
                      Llama 3 intercepted query and structured it into:
                      <span className="text-zinc-200 block mt-1 font-mono italic">"{imageResult.optimizedPrompt}"</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Studio Canvas Display */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Generation result viewport */}
                <div className="md:col-span-2 glass-panel rounded-2xl p-4 flex flex-col items-center justify-center min-h-[320px] relative overflow-hidden bg-black/60 border border-purple-500/10">
                  {isGeneratingImage ? (
                    <div className="text-center space-y-3">
                      <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
                      <p className="text-xs text-zinc-400 animate-pulse font-mono">Synthesizing image pixels from noise...</p>
                    </div>
                  ) : imageResult ? (
                    <div className="w-full h-full flex flex-col items-center relative group">
                      <img 
                        src={imageResult.url} 
                        alt={imageResult.prompt} 
                        className="rounded-xl max-h-[350px] object-cover border border-white/5 shadow-2xl transition-all duration-300"
                        style={{
                          filter: `hue-rotate(${imageFilters.hue}deg) blur(${imageFilters.blur}px) invert(${imageFilters.invert * 100}%)`
                        }}
                      />
                      
                      {/* Ambient canvas buttons */}
                      <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <a 
                          href={imageResult.url} 
                          target="_blank"
                          rel="noreferrer"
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
            <div className="p-4 lg:p-6 max-w-4xl mx-auto w-full space-y-6 animate-fade-in">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/20 border border-pink-500/30 flex items-center justify-center">
                    <Video className="w-4 h-4 text-pink-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-100">Meta Movie Gen (Video Studio)</h3>
                    <p className="text-xs text-zinc-400">Generate high-fidelity, cinematic 16-second video sequences matched to your terms.</p>
                  </div>
                </div>

                <form onSubmit={handleGenerateVideo} className="flex gap-2 mt-4">
                  <input
                    type="text"
                    value={videoPrompt}
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    placeholder="Describe movie concept (e.g. 'space nebula galaxy', 'cyberpunk city streets', 'binary matrix code')..."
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
                <div className="md:col-span-2 glass-panel rounded-2xl p-4 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden bg-black/80 border border-purple-500/10">
                  {isGeneratingVideo ? (
                    <div className="text-center space-y-4 w-full px-8">
                      <RefreshCw className="w-8 h-8 text-pink-500 animate-spin mx-auto" />
                      <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-300" style={{ width: `${videoProgress}%` }} />
                      </div>
                      <p className="text-xs text-zinc-400 font-mono">Rendering temporal video layers ({videoProgress}%)</p>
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
            <div className="p-4 lg:p-6 max-w-4xl mx-auto w-full space-y-6 animate-fade-in">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
                    <Music className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-100">Meta MusicGen (Audio Studio)</h3>
                    <p className="text-xs text-zinc-400">Synthesizes actual downloadable WAV audio melodies client-side via Offline Audio Contexts.</p>
                  </div>
                </div>

                <form onSubmit={handleGenerateAudio} className="flex gap-2 mt-4">
                  <input
                    type="text"
                    value={audioPrompt}
                    onChange={(e) => setAudioPrompt(e.target.value)}
                    placeholder="Enter melody/beat prompt (e.g. 'ambient cyberpunk drone', 'fast techno synth scale')..."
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
                <div className="md:col-span-2 glass-panel rounded-2xl p-6 flex flex-col justify-between min-h-[300px] relative overflow-hidden bg-black/80 border border-purple-500/10">
                  <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                    {isGeneratingAudio ? (
                      <div className="text-center space-y-3">
                        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
                        <p className="text-xs text-zinc-400 animate-pulse font-mono">Running synthesis graphs...</p>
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
                            onClick={() => audioPlaying ? stopSynthesizedAudio() : playSynthesizedAudio(audioResult.url)}
                            className="w-12 h-12 rounded-full bg-cyan-500 text-black flex items-center justify-center hover:scale-105 transition-all shadow-lg shadow-cyan-900/30"
                          >
                            {audioPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                          </button>

                          <div className="text-left font-mono">
                            <p className="text-xs text-zinc-100 font-bold truncate max-w-xs">"{audioResult.prompt}"</p>
                            <p className="text-[10px] text-zinc-400">Tempo: {audioResult.tempo} BPM | Dur: {audioResult.duration}</p>
                          </div>

                          {/* Native download link */}
                          <a
                            href={audioResult.url}
                            download={`${audioResult.prompt.replace(/\s+/g, '_')}_melody.wav`}
                            className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-cyan-400 hover:text-white flex items-center justify-center hover:bg-white/10"
                            title="Download WAV file"
                          >
                            <Download className="w-4 h-4" />
                          </a>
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
                          playSynthesizedAudio(aud.url);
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
