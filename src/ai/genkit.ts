import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// Only initialize the Google AI plugin if the API key is provided.
// This prevents errors when running flows that don't require the Gemini API.
export const ai = genkit({
  plugins: [
    process.env.GEMINI_API_KEY ? googleAI() : undefined,
  ].filter(p => p), // Filter out undefined plugins
});
