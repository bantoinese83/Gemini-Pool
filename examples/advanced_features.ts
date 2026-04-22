import { Gemini } from '../src/index.js';

const gemini = new Gemini('YOUR_API_KEY');

async function main() {
  console.log('🔥 Gemini Pool - Advanced Features Example\n');

  // --- 1. Streaming Response ---
  console.log('--- 1. Streaming Ask ---');
  console.log('Prompt: Write a long poem about the ocean...');
  const streamRes = await gemini.askStream('Write a long poem about the ocean');
  
  for await (const chunk of streamRes.stream) {
    process.stdout.write(chunk.text || '');
  }
  
  const final = await streamRes.response;
  console.log('\n\nFinal Stats:');
  console.log('Total tokens:', final.usage.totalTokens);
  console.log('\n');

  // --- 2. Benchmarking Models ---
  console.log('--- 2. Benchmarking Models ---');
  console.log('Comparing gemini-1.5-flash vs gemini-1.5-pro...');
  const results = await gemini.benchmark.compareModels(
    ['gemini-2.5-flash', 'gemini-2.5-pro'],
    'Explain quantum entanglement simply.'
  );
  console.table(results);
  console.log('\n');

  // --- 3. Live Session (Real-time Multimodal) ---
  console.log('--- 3. Live Session (Real-time) ---');
  const session = gemini.live;
  
  session.on('open', () => console.log('[Live] Connected to Gemini API'));
  session.on('text', (text) => console.log('[Live Bot]:', text));
  session.on('error', (err) => console.error('[Live Error]:', err));
  
  console.log('Connecting to live session...');
  // await session.connect();
  // session.sendText('Hello! Can you hear me?');
  console.log('Real-time audio/video/text capabilities ready.');
  
  console.log('\n--- 4. Advanced Tooling ---');
  console.log('Code Execution, Google Maps, and URL Context are available via AskOptions.');
}

main().catch(console.error);
