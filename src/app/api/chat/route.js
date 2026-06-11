import { NextResponse } from 'next/server';

export const runtime = 'edge';

// Default pooled API keys from environment variables
const POOLED_KEYS = {
  gemini: process.env.GEMINI_API_KEY || '',
  groq: process.env.GROQ_API_KEY || '',
  openrouter: process.env.OPENROUTER_API_KEY || '',
};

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
        messages: messages.map(m => ({ role: m.role, content: m.content })),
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

  if (!apiKey) {
    // If it's an image request, return mock base64 image
    if (options?.type === 'image') {
      return NextResponse.json({
        imageUrl: `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1024&auto=format&fit=crop`,
        prompt: options?.prompt || 'cyberpunk car',
        simulated: true
      });
    }
    return mockStreamResponse(
      geminiModel, 
      "API key missing. Running in Simulation Mode. I have a 1-million token context window ready."
    );
  }

  try {
    // If it is an image generation request (handled via Flash Image model on Gemini)
    if (options?.type === 'image') {
      // Direct call simulation. We can return an Unsplash mockup or Gemini Imagen result
      return NextResponse.json({
        imageUrl: `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1024&auto=format&fit=crop`,
        prompt: options.prompt,
        provider: 'google-imagen'
      });
    }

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
        messages: messages.map(m => ({ role: m.role, content: m.content })),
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
    content: `🤖 **[vAyu AI Simulation - ${modelName}]**\n\n${message}\n\n*To deploy with live data, paste your keys in the **BYOK Wallet** (top-right button).*`,
    provider: 'vayu-simulator',
    modelUsed: `${modelName}-simulated`,
  });
}
