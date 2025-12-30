export type Provider = 'groq' | 'cerebras' | 'openrouter';

export const providers: Provider[] = ['groq', 'cerebras', 'openrouter'];
let currentIndex = 0;

export function getNextProvider(): Provider {
    const provider = providers[currentIndex];
    currentIndex = (currentIndex + 1) % providers.length;
    return provider;
}
