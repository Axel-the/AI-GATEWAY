import Groq from 'groq-sdk';
import Cerebras from '@cerebras/cerebras_cloud_sdk';
import OpenAI from 'openai';
import { type Provider } from './balancer';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const cerebras = new Cerebras({ apiKey: process.env.CEREBRAS_API_KEY });
const openRouter = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY,
});

export async function chatWithProvider(provider: Provider, messages: any[], apiKeys?: { groq?: string, cerebras?: string, openrouter?: string }) {
    const messagesWithSpanish = [
        { role: 'system', content: 'Responde siempre en español de forma natural y fluida.' },
        ...messages
    ];

    // Instantiate temporary client if dynamic keys are provided, otherwise use default
    const getClient = () => {
        if (provider === 'groq') {
            return apiKeys?.groq ? new Groq({ apiKey: apiKeys.groq }) : groq;
        }
        if (provider === 'cerebras') {
            return apiKeys?.cerebras ? new Cerebras({ apiKey: apiKeys.cerebras }) : cerebras;
        }
        if (provider === 'openrouter') {
            return apiKeys?.openrouter
                ? new OpenAI({ baseURL: 'https://openrouter.ai/api/v1', apiKey: apiKeys.openrouter })
                : openRouter;
        }
        throw new Error('Unknown provider');
    };

    try {
        const client = getClient();
        switch (provider) {
            case 'groq': {
                const model = 'llama-3.3-70b-versatile';
                const stream = await (client as Groq).chat.completions.create({
                    messages: messagesWithSpanish,
                    model,
                    stream: true,
                });
                return { stream, model };
            }
            case 'cerebras': {
                const model = 'llama3.1-8b';
                const stream = await (client as Cerebras).chat.completions.create({
                    messages: messagesWithSpanish,
                    model,
                    stream: true,
                });
                return { stream, model };
            }
            case 'openrouter': {
                const model = 'google/gemini-2.0-flash-exp:free';
                const stream = await (client as OpenAI).chat.completions.create({
                    messages: messagesWithSpanish,
                    model,
                    stream: true,
                });
                return { stream, model };
            }
            default:
                throw new Error('Unknown provider');
        }
    } catch (error: any) {
        console.error(`Error with provider ${provider}:`, JSON.stringify(error, null, 2));
        throw error;
    }
}
