import { Gemini } from '../src/index.js';
import dotenv from 'dotenv';

dotenv.config();

const gemini = new Gemini();

async function test() {
  console.log('Testing with Gemini 2.5-flash...');
  try {
    const res = await gemini.ask('Who are you?', { model: 'gemini-2.5-flash' });
    console.log('Response:', res.text);
    console.log('SUCCESS!');
  } catch (err) {
    console.error('FAILED:', err);
    process.exit(1);
  }
}

test();
