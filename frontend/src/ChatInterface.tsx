import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Loader2, Cpu, Trash2, X, Plus, Layout, Command, Edit3 } from 'lucide-react';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    provider?: string;
    model?: string;
}

interface ChatSession {
    id: string;
    title: string;
    date: string;
    messageCount: number;
}

interface UserSettings {
    userName: string;
    systemLanguage: string;
    preferredProvider: 'balanced' | 'groq' | 'cerebras' | 'openrouter';
    showModelInfo: boolean;
    apiKeys: {
        groq: string;
        cerebras: string;
        openrouter: string;
    };
}

export const ChatInterface: React.FC = () => {
    // --- Estado Principal ---
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [editValue, setEditValue] = useState('');

    // --- Gestión de Configuración ---
    const [settings, setSettings] = useState<UserSettings>(() => {
        const saved = localStorage.getItem('ai-gateway-settings-v7');
        return saved ? JSON.parse(saved) : {
            userName: 'Richard User',
            systemLanguage: 'Español',
            preferredProvider: 'balanced',
            showModelInfo: true,
            apiKeys: {
                groq: '',
                cerebras: '',
                openrouter: ''
            }
        };
    });

    const [tempSettings, setTempSettings] = useState<UserSettings>(settings);

    const messagesEndRef = useRef<HTMLDivElement>(null);

    // --- Persistencia ---
    useEffect(() => {
        localStorage.setItem('ai-gateway-settings-v7', JSON.stringify(settings));
    }, [settings]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        fetchSessions();
    }, []);

    useEffect(() => {
        if (isSettingsOpen) {
            setTempSettings(settings);
        }
    }, [isSettingsOpen]);

    // --- Backend Calls ---
    const fetchSessions = async () => {
        try {
            const response = await fetch('http://localhost:3000/sessions');
            if (response.ok) {
                const data = await response.json();
                setSessions(data);
            }
        } catch (error) {
            console.error('Error fetching sessions:', error);
        }
    };

    const loadSession = async (id: string) => {
        setIsLoading(true);
        setCurrentSessionId(id);
        try {
            const response = await fetch(`http://localhost:3000/sessions/${id}`);
            if (response.ok) {
                const data = await response.json();
                setMessages(data.messages);
            }
        } catch (error) {
            console.error('Error loading session:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const deleteSession = async (id: string | null) => {
        if (!id) return;
        if (!window.confirm('¿Eliminar sesión?')) return;

        try {
            const response = await fetch(`http://localhost:3000/sessions/${id}`, { method: 'DELETE' });
            if (response.ok) {
                if (currentSessionId === id) {
                    setMessages([]);
                    setCurrentSessionId(null);
                }
                fetchSessions();
            }
        } catch (error) {
            console.error('Error deleting session:', error);
        }
    };

    const handleEditMessage = (index: number) => {
        setEditingIndex(index);
        setEditValue(messages[index].content);
    };

    const createNewChat = () => {
        setMessages([]);
        setCurrentSessionId(null);
    };

    const saveEdit = async (index: number) => {
        if (!editValue.trim()) return;
        const updatedMessages = messages.slice(0, index);
        const editedMsg: Message = { role: 'user', content: editValue };
        setMessages([...updatedMessages, editedMsg]);
        setEditingIndex(null);
        processChat([...updatedMessages, editedMsg]);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: Message = { role: 'user', content: input };
        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput('');
        processChat(newMessages);
    };

    const processChat = async (history: Message[]) => {
        setIsLoading(true);
        const sessionId = currentSessionId || `session_${Date.now()}`;
        if (!currentSessionId) setCurrentSessionId(sessionId);

        try {
            const response = await fetch('http://localhost:3000/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: history.map(m => ({ role: m.role, content: m.content })),
                    sessionId: sessionId,
                    provider: settings.preferredProvider !== 'balanced' ? settings.preferredProvider : undefined,
                    apiKeys: settings.apiKeys
                }),
            });

            if (!response.ok) throw new Error(`Status: ${response.status}`);

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            const provider = response.headers.get('X-Provider-Name') || 'AI';
            const model = response.headers.get('X-Model-Name') || '';

            setMessages(prev => [...prev, { role: 'assistant', content: '', provider, model }]);

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    const chunk = decoder.decode(value);
                    setMessages(prev => {
                        const next = [...prev];
                        const last = next[next.length - 1];
                        if (last && last.role === 'assistant') {
                            last.content += chunk;
                        }
                        return next;
                    });
                }
            }
            fetchSessions();
        } catch (error: any) {
            setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${error.message}` }]);
        } finally {
            setIsLoading(false);
        }
    };

    // --- Settings Modal ---
    const SettingsModal = () => (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/95 backdrop-blur-xl" onClick={() => setIsSettingsOpen(false)} />

            <div className="relative w-full max-w-lg bg-[#050505] border border-zinc-900 rounded-3xl overflow-hidden shadow-2xl animate-fade-in">
                {/* Cabecera Minimalista */}
                <div className="p-8 border-b border-zinc-900 flex items-center justify-between">
                    <h2 className="text-[11px] font-black uppercase tracking-[0.4em] text-zinc-100">Configuración del Protocolo</h2>
                    <button onClick={() => setIsSettingsOpen(false)} className="text-zinc-600 hover:text-white transition-all">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 space-y-10 max-h-[70vh] overflow-y-auto scrollbar-hide">
                    {/* Identidad */}
                    <div className="space-y-4">
                        <label className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">Identidad del Usuario</label>
                        <input
                            type="text"
                            value={tempSettings.userName}
                            onChange={e => setTempSettings({ ...tempSettings, userName: e.target.value })}
                            className="w-full h-12 bg-zinc-900/30 border border-zinc-900 rounded-xl px-4 text-xs font-bold text-white focus:outline-none focus:border-zinc-700 transition-all font-sans"
                            placeholder="Nombre..."
                        />
                    </div>

                    {/* Global Config Grid */}
                    <div className="grid grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <label className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">Idioma Maestro</label>
                            <select
                                value={tempSettings.systemLanguage}
                                onChange={e => setTempSettings({ ...tempSettings, systemLanguage: e.target.value })}
                                className="w-full h-12 bg-zinc-900/30 border border-zinc-900 rounded-xl px-4 text-[10px] font-bold text-white focus:outline-none appearance-none cursor-pointer"
                            >
                                <option>Español</option>
                                <option>English</option>
                            </select>
                        </div>
                        <div className="space-y-4">
                            <label className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">Prioridad AI</label>
                            <select
                                value={tempSettings.preferredProvider}
                                onChange={e => setTempSettings({ ...tempSettings, preferredProvider: e.target.value as any })}
                                className="w-full h-12 bg-zinc-900/30 border border-zinc-900 rounded-xl px-4 text-[10px] font-bold text-white focus:outline-none appearance-none cursor-pointer"
                            >
                                <option value="balanced">Equilibrado</option>
                                <option value="groq">Groq</option>
                                <option value="cerebras">Cerebras</option>
                                <option value="openrouter">OpenRouter</option>
                            </select>
                        </div>
                    </div>

                    {/* Telemetría */}
                    <div className="flex items-center justify-between p-5 rounded-2xl bg-[#080808] border border-zinc-900">
                        <div>
                            <p className="text-[10px] font-black text-zinc-200 uppercase tracking-widest">Telemetría de Red</p>
                            <p className="text-[8px] text-zinc-700 font-bold uppercase tracking-widest mt-1">Mostrar metadatos de hardware en cada respuesta</p>
                        </div>
                        <input
                            type="checkbox"
                            checked={tempSettings.showModelInfo}
                            onChange={e => setTempSettings({ ...tempSettings, showModelInfo: e.target.checked })}
                            className="w-5 h-5 accent-zinc-100 cursor-pointer"
                        />
                    </div>
                </div>

                {/* Footer de Acciones */}
                <div className="p-8 border-t border-zinc-900 flex justify-end gap-6 bg-[#020202]">
                    <button
                        onClick={() => setIsSettingsOpen(false)}
                        className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600 hover:text-zinc-300 transition-colors"
                    >
                        Descartar
                    </button>
                    <button
                        onClick={() => {
                            setSettings(tempSettings);
                            setIsSettingsOpen(false);
                        }}
                        className="px-10 py-3 rounded-xl bg-zinc-100 text-black text-[10px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all active:scale-95 shadow-lg"
                    >
                        Guardar Cambios
                    </button>
                </div>
            </div>
        </div>
    );

    // --- Main UI Layout (Matching User Image) ---
    return (
        <div className="flex h-screen bg-[#020202] text-zinc-100 font-sans selection:bg-zinc-800">
            {isSettingsOpen && <SettingsModal />}

            {/* Sidebar (Matching Image) */}
            <aside className={`
                ${isSidebarOpen ? 'w-64' : 'w-0'}
                transition-all duration-300 ease-in-out
                flex flex-col bg-[#020202] border-r border-zinc-900/50 z-40 overflow-hidden
            `}>
                <div className="p-5 flex flex-col h-full">
                    <button
                        onClick={createNewChat}
                        className="w-full h-11 flex items-center justify-center gap-2 rounded-lg bg-white text-black hover:bg-zinc-200 transition-all text-[11px] font-bold mb-8 shadow-sm"
                    >
                        <Plus size={16} />
                        Nueva Conversación
                    </button>

                    <div className="flex-1 overflow-hidden flex flex-col">
                        <p className="px-1 mb-6 text-[9px] font-black text-zinc-700 uppercase tracking-[0.3em]">HISTORIAL</p>

                        <nav className="flex-1 overflow-y-auto scrollbar-hide space-y-1">
                            {sessions.length === 0 ? (
                                <div className="px-2 py-4 text-[9px] text-zinc-800 font-bold uppercase tracking-widest">Sin Historial</div>
                            ) : (
                                sessions.map(s => (
                                    <div
                                        key={s.id}
                                        onClick={() => loadSession(s.id)}
                                        className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-all ${currentSessionId === s.id ? 'bg-zinc-900/60 text-zinc-100' : 'text-zinc-600 hover:text-zinc-300'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3 overflow-hidden">
                                            <div className="w-4 h-4 rounded border border-zinc-800 flex items-center justify-center shrink-0">
                                                <div className="w-1.5 h-1.5 bg-zinc-700 rounded-sm" />
                                            </div>
                                            <span className="text-[12px] truncate font-medium">{s.title}</span>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                                            className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </nav>
                    </div>

                    {/* Sidebar User Area (Matching Image) */}
                    <div className="mt-auto pt-6 border-t border-zinc-900 flex items-center justify-between px-1">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                                <User size={14} className="text-zinc-500" />
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-[11px] font-bold text-zinc-100 truncate">Richard User</p>
                                <p className="text-[9px] text-zinc-600 font-medium">AI Gateway Pro</p>
                            </div>
                        </div>
                        <button onClick={() => setIsSettingsOpen(true)} className="p-2 text-zinc-700 hover:text-zinc-400">
                            <Command size={14} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col relative bg-[#020202]">
                {/* Header (Matching Image) */}
                <header className="h-14 border-b border-zinc-900/50 flex items-center justify-between px-6 sticky top-0 z-30">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="p-1.5 text-zinc-600 hover:text-zinc-200 transition-colors"
                        >
                            <Layout size={18} />
                        </button>
                        <div className="h-4 w-px bg-zinc-800" />
                        <h1 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                            {currentSessionId ? sessions.find(s => s.id === currentSessionId)?.title : 'Panel de Control'}
                        </h1>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/50 border border-zinc-800">
                            <div className="w-1.5 h-1.5 bg-zinc-700 rounded-full" />
                            <span className="text-[9px] font-bold text-zinc-500 tracking-widest uppercase">BALANCED</span>
                        </div>
                    </div>
                </header>

                {/* Messages / Welcome Central (Matching Image) */}
                <div className="flex-1 overflow-y-auto scrollbar-hide px-6">
                    <div className="max-w-4xl mx-auto py-12 space-y-8">
                        {messages.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-24 text-center">
                                <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 mb-8">
                                    <Cpu className="w-8 h-8 text-zinc-400" />
                                </div>
                                <h1 className="text-2xl font-bold text-white mb-3">Central de Inteligencia</h1>
                                <p className="text-zinc-500 text-[13px] max-w-sm mb-16">
                                    Accede a modelos de vanguardia en una sola interfaz segura y minimalista.
                                </p>

                                <div className="grid grid-cols-2 gap-4 w-full max-w-2xl px-4">
                                    {['ANÁLISIS LOGÍSTICO', 'CORRECCIÓN DE BUG', 'REDACCIÓN EJECUTIVA', 'BRAINSTORMING'].map((t, i) => (
                                        <button
                                            key={i}
                                            onClick={() => setInput(t)}
                                            className="p-6 text-left rounded-xl border border-zinc-900 bg-[#050505] hover:bg-zinc-900 transition-all group"
                                        >
                                            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] group-hover:text-zinc-400">{t}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {messages.map((msg, idx) => (
                            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`flex flex-col gap-2 w-full max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                    <div className={`group relative px-6 py-4 rounded-2xl text-[14px] leading-relaxed border transition-all ${msg.role === 'user'
                                        ? 'bg-white text-black font-bold border-transparent'
                                        : 'bg-zinc-900/40 border-zinc-800/80 text-zinc-200'
                                        }`}>
                                        {msg.role === 'user' && !isLoading && editingIndex !== idx && (
                                            <button
                                                onClick={() => handleEditMessage(idx)}
                                                className="absolute -left-10 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-2 text-zinc-500 hover:text-white transition-all"
                                                title="Editar"
                                            >
                                                <Edit3 size={14} />
                                            </button>
                                        )}

                                        {editingIndex === idx ? (
                                            <div className="space-y-4 min-w-[280px]">
                                                <textarea
                                                    value={editValue}
                                                    onChange={e => setEditValue(e.target.value)}
                                                    className="w-full bg-black/20 border border-zinc-200/20 rounded-xl p-3 text-black text-sm outline-none resize-none"
                                                    rows={Math.max(2, editValue.split('\n').length)}
                                                    autoFocus
                                                />
                                                <div className="flex justify-end gap-3">
                                                    <button onClick={() => setEditingIndex(null)} className="text-[9px] font-bold text-zinc-500 hover:text-black uppercase tracking-widest transition-colors">Abortar</button>
                                                    <button onClick={() => saveEdit(idx)} className="text-[9px] font-bold text-black uppercase tracking-widest transition-colors">Actualizar</button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="whitespace-pre-wrap">{msg.content}</div>
                                        )}
                                    </div>
                                    {msg.role === 'assistant' && msg.provider && settings.showModelInfo && (
                                        <div className="flex items-center gap-2 px-2">
                                            <span className="text-[9px] font-bold text-zinc-700 uppercase tracking-widest">{msg.provider} / {msg.model}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Input Area (Matching Image) */}
                <div className="max-w-4xl w-full mx-auto px-10 pb-10 pt-4">
                    <form onSubmit={handleSubmit} className="relative flex items-center bg-[#050505] border border-zinc-900 rounded-2xl p-2 px-6 shadow-xl focus-within:border-zinc-700 transition-all">
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSubmit(e);
                                }
                            }}
                            placeholder="Comience a escribir..."
                            className="flex-1 bg-transparent text-white placeholder-zinc-800 py-4 focus:outline-none text-[14px] resize-none max-h-40"
                            rows={1}
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="p-3 text-zinc-700 hover:text-zinc-400 transition-colors"
                        >
                            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={20} />}
                        </button>
                    </form>
                    <div className="mt-8 flex justify-center">
                        <p className="text-[9px] font-black text-zinc-800 uppercase tracking-[0.4em]">AI GATEWAY - RESILIENCE ENGINE</p>
                    </div>
                </div>
            </main>
        </div>
    );
};
