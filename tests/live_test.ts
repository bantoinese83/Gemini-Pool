import { Gemini } from '../src/index.js';
import dotenv from 'dotenv';

dotenv.config();

const gemini = new Gemini();

async function test() {
  console.log('Testing with real API...');
  try {
    const res = await gemini.ask('Say "Gemini Pool is Alive!"');
    console.log('Response:', res.text);
    console.log('Usage:', res.usage);
    console.log('SUCCESS!');
  } catch (err) {
    console.error('FAILED:', err);
    process.exit(1);
  }
}

test();
