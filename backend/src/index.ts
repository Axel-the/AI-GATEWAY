import { getNextProvider } from './balancer';
import { chatWithProvider } from './providers';

const server = Bun.serve({
    port: 3000,
    async fetch(req) {
        const url = new URL(req.url);

        // CORS
        if (req.method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type',
                },
            });
        }

        if (url.pathname === '/chat' && req.method === 'POST') {
            try {
                const { messages } = await req.json();
                const provider = getNextProvider();
                console.log(`Routing to: ${provider}`);

                const stream = await chatWithProvider(provider, messages);

                // Convert AsyncIterable to ReadableStream
                const readableSignal = new ReadableStream({
                    async start(controller) {
                        for await (const chunk of stream) {
                            const content = chunk.choices[0]?.delta?.content || '';
                            if (content) {
                                controller.enqueue(new TextEncoder().encode(content));
                            }
                        }
                        controller.close();
                    },
                });

                return new Response(readableSignal, {
                    headers: {
                        'Content-Type': 'text/plain; charset=utf-8',
                        'Access-Control-Allow-Origin': '*',
                        'X-Provider-Name': provider,
                    },
                });
            } catch (err) {
                return new Response(JSON.stringify({ error: String(err) }), {
                    status: 500,
                    headers: { 'Access-Control-Allow-Origin': '*' }
                });
            }
        }

        return new Response('Not Found', { status: 404 });
    },
});

console.log(`Listening on http://localhost:${server.port}`);
