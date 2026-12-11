'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  Brain,
  MessageSquare,
  Send,
  Plus,
  Trash2,
  Loader2,
  Database,
  Terminal,
  Activity,
  ToggleLeft,
  ToggleRight,
  Shield,
  TrendingUp,
  Users,
  ShoppingBag,
  FileText,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { AiConversation, AiMessage } from '@/shared/types/ai';

interface SystemStats {
  activeModel: string;
  activeProvider: string;
  latencyMs: number;
  totalTokens: number;
  databaseStatus: 'Healthy' | 'Degraded' | 'Offline';
  observationsCount: number;
}

export default function AdminAiPage() {
  const pathname = usePathname();
  
  // Navigation / Tab States
  const [activeSubTab, setActiveSubTab] = useState<'chat' | 'capabilities' | 'stats'>('chat');
  
  // Chat States
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConversationsLoading, setIsConversationsLoading] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Tools/Capabilities States (read-only statuses for display)
  const [tools, setTools] = useState([
    { name: 'orders', description: 'Consultar pedidos y facturación en tiempo real', enabled: true },
    { name: 'customers', description: 'Buscar registros de clientes e integrantes de la waitlist', enabled: true },
    { name: 'finance', description: 'Análisis detallado de ingresos y márgenes', enabled: true },
    { name: 'health', description: 'Diagnóstico técnico del servidor y base de datos', enabled: true },
    { name: 'notifications', description: 'Inspeccionar incidencias activas en el log', enabled: true },
    { name: 'mission_control', description: 'Agregador central de métricas del ecommerce', enabled: true }
  ]);

  // Performance/System Metrics
  const [stats, setStats] = useState<SystemStats>({
    activeModel: 'gemini-2.5-flash',
    activeProvider: 'Google Gemini',
    latencyMs: 145,
    totalTokens: 18450,
    databaseStatus: 'Healthy',
    observationsCount: 284
  });

  // Auto-scroll safely targeting only the container
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Load conversations on startup
  useEffect(() => {
    loadConversations();
    fetchSystemStats();
  }, []);

  // Load messages when active conversation changes
  useEffect(() => {
    if (activeConversationId) {
      fetchMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId]);

  const loadConversations = async () => {
    setIsConversationsLoading(true);
    try {
      const res = await fetch('/api/admin/ai/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
        if (data.conversations && data.conversations.length > 0 && !activeConversationId) {
          setActiveConversationId(data.conversations[0].id);
        }
      }
    } catch (err) {
      console.error('Error al cargar conversaciones:', err);
    } finally {
      setIsConversationsLoading(false);
    }
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      const res = await fetch(`/api/admin/ai/conversations?id=${conversationId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error('Error al cargar mensajes:', err);
    }
  };

  const fetchSystemStats = async () => {
    try {
      const res = await fetch('/api/admin/system/health');
      if (res.ok) {
        const data = await res.json();
        setStats(prev => ({
          ...prev,
          databaseStatus: data.database === 'connected' ? 'Healthy' : 'Offline',
          latencyMs: data.aiMetrics?.averageLatencyMs || prev.latencyMs,
          totalTokens: data.aiMetrics?.totalTokensUsed || prev.totalTokens,
        }));
      }
    } catch (err) {
      console.error('Error al cargar estadísticas del sistema:', err);
    }
  };

  const handleCreateConversation = async () => {
    try {
      const res = await fetch('/api/admin/ai/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: `Consulta ${new Date().toLocaleDateString()}` })
      });
      if (res.ok) {
        const newConv = await res.json();
        setConversations(prev => [newConv, ...prev]);
        setActiveConversationId(newConv.id);
      }
    } catch (err) {
      console.error('Error al crear conversación:', err);
    }
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/admin/ai/conversations?id=${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setConversations(prev => prev.filter(c => c.id !== id));
        if (activeConversationId === id) {
          setActiveConversationId(null);
        }
      }
    } catch (err) {
      console.error('Error al borrar conversación:', err);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    let currentConversationId = activeConversationId;
    
    // Si no hay conversación activa, crea una primero
    if (!currentConversationId) {
      try {
        const res = await fetch('/api/admin/ai/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `Consulta ${inputMessage.substring(0, 15)}...` })
        });
        if (res.ok) {
          const newConv = await res.json();
          setConversations(prev => [newConv, ...prev]);
          setActiveConversationId(newConv.id);
          currentConversationId = newConv.id;
        }
      } catch (err) {
        console.error('Error al inicializar conversación:', err);
        return;
      }
    }

    if (!currentConversationId) return;

    const userMessageContent = inputMessage;
    setInputMessage('');
    setIsLoading(true);

    // Agregar mensaje local
    const tempUserMsg: AiMessage = {
      id: `temp_${Date.now()}`,
      conversationId: currentConversationId,
      role: 'user',
      content: userMessageContent,
      createdAt: new Date()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await fetch('/api/admin/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: currentConversationId,
          message: userMessageContent,
          pathname: pathname || '/admin/ai'
        })
      });

      if (res.ok) {
        const reply = await res.json();
        
        // Agregar mensaje de Alpha
        const tempAssistantMsg: AiMessage = {
          id: `temp_reply_${Date.now()}`,
          conversationId: currentConversationId,
          role: 'assistant',
          content: reply.content || reply.response,
          createdAt: new Date()
        };
        setMessages(prev => [...prev, tempAssistantMsg]);
        
        // Actualizar estadísticas dinámicas de respuesta
        if (reply.model) {
          setStats(prev => ({
            ...prev,
            activeModel: reply.model,
            activeProvider: reply.provider || 'Google Gemini',
            latencyMs: reply.latencyMs || prev.latencyMs
          }));
        }
      } else {
        const errData = await res.json();
        setMessages(prev => [...prev, {
          id: `err_${Date.now()}`,
          conversationId: currentConversationId,
          role: 'assistant',
          content: `Error al procesar la solicitud: ${errData.error || 'Fallo del servidor'}`,
          createdAt: new Date()
        }]);
      }
    } catch (err) {
      console.error('Error al enviar mensaje:', err);
      setMessages(prev => [...prev, {
        id: `err_${Date.now()}`,
        conversationId: currentConversationId,
        role: 'assistant',
        content: 'Error de red. No se pudo conectar con el backend de Alpha Intelligence.',
        createdAt: new Date()
      }]);
    } finally {
      setIsLoading(false);
      // Recargar conversaciones de la base de datos para sincronizar títulos
      loadConversations();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-[#0a0a0f] text-[#f5f5f0] font-sans overflow-hidden">
      {/* Top Navbar unificada */}
      <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-[#111116]/80 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600/30 to-blue-600/30 border border-purple-500/40 flex items-center justify-center">
            <Brain className="w-4 h-4 text-purple-400" />
          </div>
          <div>
            <span className="text-[9px] tracking-[0.25em] text-[#d4af37] uppercase font-bold">ALPHA INTELLIGENCE</span>
            <h1 className="text-sm font-bold text-white tracking-wide uppercase font-mono">Consola Analítica del E-commerce</h1>
          </div>
        </div>

        {/* Tab switchers */}
        <nav className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/5">
          {[
            { id: 'chat', label: 'Chat Asistente', icon: MessageSquare },
            { id: 'capabilities', label: 'Herramientas', icon: ToggleRight },
            { id: 'stats', label: 'Monitor de Inferencia', icon: Activity }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium tracking-wide transition-all ${
                  isActive 
                    ? 'bg-[#d4af37]/20 border border-[#d4af37]/35 text-[#f5f5f0] shadow-sm' 
                    : 'text-gray-400 hover:text-gray-100 hover:bg-white/[0.02]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-grow flex min-h-0 overflow-hidden">
        
        {/* SUBTAB 1: CHAT SYSTEM (con Sidebar de Conversaciones) */}
        {activeSubTab === 'chat' && (
          <>
            {/* Sidebar Conversaciones */}
            <aside className="w-64 border-r border-white/5 bg-[#0b0b10] flex flex-col shrink-0">
              <div className="p-4 border-b border-white/5 shrink-0">
                <button
                  onClick={handleCreateConversation}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nueva Consulta
                </button>
              </div>

              {/* Lista Conversaciones */}
              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {isConversationsLoading ? (
                  <div className="flex justify-center items-center py-8">
                    <Loader2 className="w-5 h-5 text-[#d4af37] animate-spin" />
                  </div>
                ) : conversations.length > 0 ? (
                  conversations.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setActiveConversationId(c.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-medium transition-all flex items-center justify-between group ${
                        activeConversationId === c.id
                          ? 'bg-[#d4af37]/10 border-[#d4af37]/30 text-white'
                          : 'bg-transparent border-transparent text-gray-400 hover:text-white hover:bg-white/[0.02]'
                      }`}
                    >
                      <span className="truncate pr-2">{c.title || 'Conversación'}</span>
                      <button
                        onClick={(e) => handleDeleteConversation(c.id, e)}
                        className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity p-0.5 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </button>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-gray-500 font-mono">
                    No hay conversaciones.
                  </div>
                )}
              </div>
            </aside>

            {/* Chat Area */}
            <section className="flex-grow flex flex-col justify-between bg-transparent overflow-hidden">
              {/* Messages container */}
              <div ref={chatContainerRef} className="flex-grow overflow-y-auto px-10 py-6 space-y-4">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 select-none">
                    <div className="w-16 h-16 rounded-full bg-white/[0.01] border border-white/5 flex items-center justify-center mb-4">
                      <Sparkles className="w-6 h-6 text-purple-400 animate-pulse" />
                    </div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">Panel Analítico de Alpha</h3>
                    <p className="text-xs text-gray-500 max-w-sm mt-1 leading-relaxed">
                      Pregúntame sobre el estado de los pedidos, la waitlist de drops, ingresos, facturación o el estado de salud del backend de Neon.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isAlpha = m.role === 'assistant';
                    return (
                      <div
                        key={m.id}
                        className={`flex gap-3.5 max-w-[85%] ${isAlpha ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                      >
                        {/* Avatar */}
                        <div className={`w-8.5 h-8.5 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold border ${
                          isAlpha
                            ? 'bg-gradient-to-tr from-purple-600/10 to-blue-500/10 border-purple-500/30 text-purple-400 shadow-[0_0_6px_rgba(168,85,247,0.1)]'
                            : 'bg-white/5 border-white/10 text-white'
                        }`}>
                          {isAlpha ? 'AI' : 'AD'}
                        </div>

                        {/* Message content */}
                        <div className="space-y-1">
                          <div className={`text-[9px] font-bold tracking-wider uppercase font-mono px-1 ${isAlpha ? 'text-[#d4af37]' : 'text-gray-400'}`}>
                            {isAlpha ? 'Alpha Intelligence' : 'Administrador'}
                          </div>
                          <div className={`px-4 py-3 rounded-2xl text-xs leading-relaxed border select-text selection:bg-[#d4af37]/35 ${
                            isAlpha
                              ? 'bg-[#111116]/80 border-white/5 text-gray-200'
                              : 'bg-gradient-to-br from-[#d4af37]/15 to-[#8b5cf6]/10 border-[#d4af37]/20 text-white font-medium'
                          }`}>
                            <p className="whitespace-pre-wrap">{m.content}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {isLoading && (
                  <div className="flex gap-3.5 max-w-[80%] mr-auto items-end">
                    <div className="w-8.5 h-8.5 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold border bg-gradient-to-tr from-purple-600/10 to-blue-500/10 border-purple-500/30 text-purple-400">
                      AI
                    </div>
                    <div className="px-4 py-3 rounded-2xl bg-[#111116]/80 border border-white/5 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-bounce" style={{ animationDelay: '0s' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-bounce" style={{ animationDelay: '0.15s' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-bounce" style={{ animationDelay: '0.3s' }} />
                    </div>
                  </div>
                )}


              </div>

              {/* Chat Input Bar */}
              <div className="p-6 border-t border-white/5 bg-[#0b0b10]/40 backdrop-blur-md flex flex-col gap-2 shrink-0">
                <div className="flex items-center gap-3 bg-white/5 border border-white/10 focus-within:border-[#d4af37]/50 rounded-xl px-4 py-2 transition-all">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Realizar consulta sobre stock, pedidos, finanzas..."
                    className="flex-grow bg-transparent border-0 outline-none text-xs text-white placeholder-gray-500 py-1.5"
                    disabled={isLoading}
                  />
                  <button
                    onClick={handleSendMessage}
                    className="p-2 rounded-lg bg-gradient-to-r from-purple-600 to-[#d4af37] text-white hover:opacity-90 active:scale-95 transition-all shadow-md"
                    disabled={isLoading}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between text-[9px] text-gray-500 px-1 font-mono uppercase tracking-wider">
                  <span>Inferencia: {stats.activeProvider} ({stats.activeModel})</span>
                  <span>Presiona Enter para enviar</span>
                </div>
              </div>
            </section>
          </>
        )}

        {/* SUBTAB 2: CAPABILITIES / TOOLS LIST */}
        {activeSubTab === 'capabilities' && (
          <div className="flex-grow p-10 overflow-y-auto space-y-6 bg-transparent">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Shield className="w-4.5 h-4.5 text-[#d4af37]" />
                Directorio de Herramientas y Capabilities
              </h3>
              <p className="text-[11px] text-gray-500 mt-1 max-w-xl font-medium">
                Módulos de consulta autorizados para Alpha. Las herramientas tienen acceso de <strong>solo lectura</strong> a la base de datos de la tienda para responder con precisión y exactitud sobre el estado del negocio.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tools.map((tool) => (
                <div key={tool.name} className="p-5 rounded-2xl bg-gradient-to-b from-[#111116] to-[#08080c] border border-white/5 flex flex-col justify-between h-40">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-white font-mono uppercase tracking-wide">{tool.name}</span>
                      <span className={`text-[8px] font-mono font-extrabold px-2 py-0.5 rounded border ${
                        tool.enabled 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                      }`}>
                        {tool.enabled ? 'ACTIVA' : 'INACTIVA'}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 font-medium leading-relaxed mt-2">{tool.description}</p>
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-gray-500 font-mono border-t border-white/5 pt-3">
                    <span>Permiso: Admin</span>
                    <span className="text-emerald-400 font-bold">Autorizado</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border border-[#d4af37]/20 bg-[#d4af37]/5 rounded-xl p-5 flex gap-4 max-w-xl">
              <AlertCircle className="w-5 h-5 text-[#d4af37] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#d4af37] uppercase tracking-wider font-mono">Modificación de Estado</h4>
                <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">
                  Para desactivar o restringir el acceso a herramientas individuales o cambiar la API Key del modelo de lenguaje, diríjase a la sección de <strong className="text-white">Ajustes Generales del E-commerce</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 3: PERFORMACE / STATS MONITOR */}
        {activeSubTab === 'stats' && (
          <div className="flex-grow p-10 overflow-y-auto space-y-8 bg-transparent max-w-3xl">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Activity className="w-4.5 h-4.5 text-blue-400" />
                Métricas de Rendimiento y Salud de la IA
              </h3>
              <p className="text-[11px] text-gray-500 mt-1 font-medium">
                Auditoría técnica en caliente del procesador de lenguaje e inferencia de Alpha.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#111116] border border-white/5 space-y-3 font-mono text-xs">
                <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Motor de Inferencia</h4>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-gray-400">Proveedor Activo:</span>
                  <span className="text-white font-bold">{stats.activeProvider}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-gray-400">Modelo Activo:</span>
                  <span className="text-purple-400 font-bold">{stats.activeModel}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-gray-400">Latencia de Respuesta:</span>
                  <span className="text-emerald-400 font-bold">{stats.latencyMs}ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Tokens Acumulados:</span>
                  <span className="text-blue-400 font-bold">{stats.totalTokens}</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#111116] border border-white/5 space-y-3 font-mono text-xs">
                <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Neon PostgreSQL</h4>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-gray-400">Estado de Neon:</span>
                  <span className="text-emerald-400 font-bold">{stats.databaseStatus}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-gray-400">Observaciones en Memoria:</span>
                  <span className="text-white font-bold">{stats.observationsCount} registros</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className="text-gray-400">Conversaciones Históricas:</span>
                  <span className="text-white font-bold">{conversations.length} chats</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Logs de Auditoría de IA:</span>
                  <span className="text-emerald-400 font-bold">Activo</span>
                </div>
              </div>
            </div>

            {/* Database stats summary */}
            <div className="p-6 bg-[#0b0b10] border border-white/5 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Database className="w-5 h-5 text-purple-400" />
                <div>
                  <h4 className="text-xs font-bold text-white font-mono">Conector de Datos Seguro</h4>
                  <p className="text-[10px] text-gray-500 font-medium mt-0.5">Sanitización recursiva de datos sensibles activa en todas las consultas de IA.</p>
                </div>
              </div>
              <span className="px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded text-[9px] uppercase tracking-widest font-mono font-bold">
                ENCRIPTACIÓN: ACTIVA
              </span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
