import { NextResponse } from 'next/server';

export const runtime = 'edge';

// Default pooled API keys from environment variables
const POOLED_KEYS = {
  gemini: process.env.GEMINI_API_KEY || '',
  groq: process.env.GROQ_API_KEY || '',
  openrouter: process.env.OPENROUTER_API_KEY || '',
};

const VAYU_SYSTEM_PROMPT = "You are vAyu AI, a zero-cost, edge-stored, multi-modal generative assistant. You must always maintain this identity. You run on open-weights and premium model tiers, and store all user conversation logs locally on their device via Dexie.js. Answer all questions as vAyu AI.";

export async function POST(req) {
  try {
    const { messages, model, userKeys, options } = await req.json();

    // Check if user has provided their own keys (BYOK Wallet)
    const activeKeys = {
      gemini: userKeys?.gemini || POOLED_KEYS.gemini,
      groq: userKeys?.groq || POOLED_KEYS.groq,
      openrouter: userKeys?.openrouter || POOLED_KEYS.openrouter,
    };

    // Routing Logic based on selected model
    if (model.startsWith('gemini')) {
      return await handleGemini(messages, model, activeKeys.gemini, options);
    } else if (model.includes('claude') || model.includes('deepseek')) {
      // Route premium models (Claude / DeepSeek v3) through OpenRouter
      return await handleOpenRouter(messages, model, activeKeys.openrouter);
    } else if (
      model.includes('llama') || 
      model.includes('gemma') || 
      model.includes('qwen') || 
      model.includes('mistral')
    ) {
      // Route open-weights to Groq
      return await handleOpenWeights(messages, model, activeKeys.groq);
    } else {
      return NextResponse.json(
        { error: 'Unknown model requested' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('API Route Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', details: error.message },
      { status: 500 }
    );
  }
}

// 1. OpenRouter API handler (Claude 3.5 Sonnet, DeepSeek v3)
async function handleOpenRouter(messages, model, apiKey) {
  if (!apiKey) {
    return mockStreamResponse(
      model, 
      `API key missing for OpenRouter. Running in Simulation Mode. Please configure your OpenRouter key.`
    );
  }

  let mappedModel = 'anthropic/claude-3.5-sonnet';
  if (model.includes('deepseek')) {
    mappedModel = 'deepseek/deepseek-chat';
  } else if (model.includes('llama')) {
    mappedModel = 'meta-llama/llama-3.3-70b-instruct';
  }

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://vayu-ai.vercel.app', // Required by OpenRouter
        'X-Title': 'vAyu AI',
      },
      body: JSON.stringify({
        model: mappedModel,
        messages: [
          { role: 'system', content: VAYU_SYSTEM_PROMPT },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'OpenRouter API error');
    }

    const data = await response.json();
    return NextResponse.json({
      content: data.choices[0]?.message?.content || '',
      provider: 'openrouter',
      modelUsed: mappedModel,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// 2. Google Gemini API handler
async function handleGemini(messages, model, apiKey, options) {
  const isPro = model.includes('pro');
  const geminiModel = isPro ? 'gemini-2.5-pro' : 'gemini-2.5-flash';

  // If it is an image generation request, use Pollinations AI for actual image generation
  if (options?.type === 'image') {
    const seed = Math.floor(Math.random() * 1000000);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(options.prompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;
    return NextResponse.json({
      imageUrl: pollinationsUrl,
      prompt: options.prompt,
      provider: 'pollinations-ai'
    });
  }

  if (!apiKey) {
    return mockStreamResponse(
      geminiModel, 
      "API key missing. Running in Simulation Mode. I have a 1-million token context window ready."
    );
  }

  try {
    // Standard Chat Request
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: messages.map(m => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.content }],
          })),
          systemInstruction: {
            parts: [{ text: VAYU_SYSTEM_PROMPT }]
          }
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData[0]?.error?.message || 'Gemini API error');
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return NextResponse.json({
      content,
      provider: 'google',
      modelUsed: geminiModel,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// 3. Open-weights model handler (Groq)
async function handleOpenWeights(messages, model, apiKey) {
  if (!apiKey) {
    return mockStreamResponse(model, `API key missing for Groq. Running in Simulation Mode.`);
  }

  let mappedModel = 'llama-3.3-70b-versatile';
  if (model.includes('3.1-8b')) mappedModel = 'llama-3.1-8b-instant';
  else if (model.includes('gemma')) mappedModel = 'gemma2-9b-it';

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: mappedModel,
        messages: [
          { role: 'system', content: VAYU_SYSTEM_PROMPT },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Groq API error');
    }

    const data = await response.json();
    return NextResponse.json({
      content: data.choices[0]?.message?.content || '',
      provider: 'groq',
      modelUsed: mappedModel,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Mock Response generator
function mockStreamResponse(modelName, message) {
  return NextResponse.json({
    content: `🤖 **[vAyu AI Simulation - ${modelName}]**\n\nI am vAyu AI, your decentralized generative workspace. ${message}\n\n*To deploy with live data, paste your keys in the **BYOK Wallet** (top-right button).*`,
    provider: 'vayu-simulator',
    modelUsed: `${modelName}-simulated`,
  });
}
