import { getNextProvider, providers } from './src/balancer';
import { chatWithProvider } from './src/providers';
import { join } from 'path';
import { readdir, readFile, writeFile, mkdir, unlink } from 'fs/promises';

const SESSIONS_DIR = join(import.meta.dir, 'sessions');

// Ensure sessions directory exists
try {
    await mkdir(SESSIONS_DIR, { recursive: true });
} catch (e) { }

const PORT = process.env.PORT || 3000;

const server = Bun.serve({
    port: PORT,
    async fetch(req) {
        const url = new URL(req.url);
        const path = url.pathname.replace(/\/$/, ''); // Remove trailing slash
        const method = req.method;

        console.log(`[${new Date().toISOString()}] ${method} ${path}`);

        // CORS
        if (req.method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type',
                },
            });
        }

        // List sessions
        if (path === '/sessions' && method === 'GET') {
            try {
                const files = await readdir(SESSIONS_DIR);
                const sessions = await Promise.all(
                    files
                        .filter(f => f.endsWith('.json'))
                        .map(async f => {
                            const content = await readFile(join(SESSIONS_DIR, f), 'utf-8');
                            const data = JSON.parse(content);
                            return {
                                id: f.replace('.json', ''),
                                title: data.messages?.[0]?.content?.substring(0, 70) || 'Sin título',
                                date: data.updatedAt || new Date().toISOString(),
                                messageCount: data.messages?.length || 0
                            };
                        })
                );
                return new Response(JSON.stringify(sessions.sort((a, b) => b.date.localeCompare(a.date))), {
                    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
                });
            } catch (err) {
                return new Response(JSON.stringify({ error: 'Failed to list sessions' }), { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } });
            }
        }

        // Get specific session
        if (path.startsWith('/sessions/') && method === 'GET') {
            try {
                const sessionId = path.split('/').pop();
                const content = await readFile(join(SESSIONS_DIR, `${sessionId}.json`), 'utf-8');
                return new Response(content, {
                    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
                });
            } catch (err) {
                return new Response(JSON.stringify({ error: 'Session not found' }), { status: 404, headers: { 'Access-Control-Allow-Origin': '*' } });
            }
        }

        // Delete specific session
        if (path.startsWith('/sessions/') && method === 'DELETE') {
            try {
                const sessionId = path.split('/').pop();
                const sessionPath = join(SESSIONS_DIR, `${sessionId}.json`);
                console.log(`[DELETE] Request for session: ${sessionId}`);
                await unlink(sessionPath).catch(e => console.error("Unlink error:", e));
                return new Response(JSON.stringify({ success: true }), {
                    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
                });
            } catch (err) {
                console.error("Delete handler error:", err);
                return new Response(JSON.stringify({ error: 'Failed to delete session' }), { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } });
            }
        }

        if (path === '/chat' && method === 'POST') {
            try {
                const body = await req.json() as { messages: any[], sessionId?: string, apiKeys?: any };
                const { messages, sessionId = `session_${Date.now()}`, apiKeys } = body;

                if (!messages || !Array.isArray(messages)) {
                    throw new Error("Invalid messages format");
                }

                let lastError = null;
                for (let i = 0; i < providers.length; i++) {
                    const provider = getNextProvider();
                    try {
                        console.log(`[${new Date().toISOString()}] Routing request to: ${provider} (Attempt ${i + 1}/${providers.length})`);
                        const { stream, model } = await chatWithProvider(provider, messages, apiKeys);

                        const readableSignal = new ReadableStream({
                            async start(controller) {
                                let fullResponse = "";
                                try {
                                    for await (const chunk of stream) {
                                        const content = (chunk as any).choices[0]?.delta?.content || '';
                                        if (content) {
                                            fullResponse += content;
                                            controller.enqueue(new TextEncoder().encode(content));
                                        }
                                    }

                                    // Guardar en disco al terminar
                                    const updatedMessages = [
                                        ...messages,
                                        { role: 'assistant', content: fullResponse, provider, model }
                                    ];
                                    await writeFile(
                                        join(SESSIONS_DIR, `${sessionId}.json`),
                                        JSON.stringify({
                                            id: sessionId,
                                            messages: updatedMessages,
                                            updatedAt: new Date().toISOString()
                                        }, null, 2)
                                    );

                                } catch (streamErr) {
                                    console.error("Stream processing error:", streamErr);
                                } finally {
                                    controller.close();
                                }
                            },
                        });

                        return new Response(readableSignal, {
                            headers: {
                                'Content-Type': 'text/plain; charset=utf-8',
                                'Access-Control-Allow-Origin': '*',
                                'Access-Control-Expose-Headers': 'X-Provider-Name, X-Model-Name',
                                'X-Provider-Name': provider,
                                'X-Model-Name': model,
                            },
                        });
                    } catch (err: any) {
                        console.error(`[FAIL] Provider ${provider} failed:`, err.message || err);
                        lastError = err;
                        // Continue to next provider in loop
                    }
                }

                // If we reach here, all providers failed
                throw lastError || new Error("All providers failed to respond");
            } catch (err: any) {
                console.error("Backend Error:", err);
                return new Response(JSON.stringify({
                    error: err.message || "Internal Server Error",
                    details: err.stack
                }), {
                    status: 500,
                    headers: {
                        'Access-Control-Allow-Origin': '*',
                        'Content-Type': 'application/json'
                    }
                });
            }
        }

        console.log(`[${new Date().toISOString()}] No route matched for: ${method} ${path}`);
        return new Response('AI Gateway Alive!', {
            status: 200,
            headers: { 'Access-Control-Allow-Origin': '*' }
        });
    },
});

console.log(`\n🚀 AI Gateway Server started!`);
console.log(`📌 URL: http://localhost:${server.port}`);
console.log(`🛠 Providers: Groq, Cerebras, OpenRouter\n`);