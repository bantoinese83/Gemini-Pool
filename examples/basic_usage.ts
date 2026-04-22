import { Gemini } from '../src/index.js';

// Initialize with your API Key from https://aistudio.google.com/app/apikey
const gemini = new Gemini('YOUR_API_KEY');

async function main() {
  console.log('🌟 Gemini Pool - Basic Usage Example\n');

  // --- 1. Simple Text Generation ---
  console.log('--- 1. Basic Ask ---');
  const response = await gemini.ask('Why is the sky blue?');
  console.log('Bot:', response.text);
  console.log(`Tokens used: ${response.usage.totalTokens}\n`);

  // --- 2. Structured Output (JSON) ---
  console.log('--- 2. Structured Output (JSON) ---');
  // Pass a JSON Schema to enforce structured responses
  const cityInfo = await gemini.ask('Tell me about Tokyo', {
    schema: {
      type: 'object',
      properties: {
        population: { type: 'number' },
        country: { type: 'string' },
        landmarks: { type: 'array', items: { type: 'string' } },
      },
    },
  });
  console.log('City Data:', JSON.parse(cityInfo.text));
  console.log('\n');

  // --- 3. Thinking (Reasoning) ---
  console.log('--- 3. Thinking (Gemini 2.0 Reasoning) ---');
  const math = await gemini.think(
    'If I have 3 apples and you give me 5 oranges, how many fruits do I have? Explain step by step.',
  );
  console.log('Bot:', math.text);
  console.log('\n');

  // --- 4. Grounding (Google Search) ---
  console.log('--- 4. Grounding (Google Search) ---');
  const news = await gemini.ask('What are the latest news about SpaceX?', {
    useSearch: true,
  });
  console.log('Bot:', news.text);
  console.log('\n');

  // --- 5. Chat Session (Stateful) ---
  console.log('--- 5. Chat Session ---');
  const chat = await gemini.createChat();
  
  const res1 = await chat.send('Hi, I am Bob.');
  console.log('User: Hi, I am Bob.');
  console.log('Bot:', res1.text);
  
  const res2 = await chat.send('What is my name?');
  console.log('User: What is my name?');
  console.log('Bot:', res2.text);
  console.log('\n');

  console.log('✅ Basic examples completed.');
}

main().catch(console.error);
