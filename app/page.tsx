'use client';

import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot, Brain, Check, ChevronDown, CircleHelp, Compass, Database, Globe2, Heart,
  Menu, MessageCircle, Plus, Search, Send, Settings2, Sparkles, Trash2, WandSparkles, X,
} from 'lucide-react';

type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string };
type ChatSession = { id: string; title: string; messages: ChatMessage[]; summary: string; updatedAt: number };
type ModelOption = { id: string; name: string; context_length: number | null };
type SearchResult = { title: string; extract: string; url: string };

const STORAGE_KEY = 'arabio-ai-local-v1';
const FIRST_CHAT: ChatSession = {
  id: 'welcome', title: 'Nova conversa', messages: [], summary: '', updatedAt: Date.now(),
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function Home() {
  const [chats, setChats] = useState<ChatSession[]>([FIRST_CHAT]);
  const [activeId, setActiveId] = useState('welcome');
  const [input, setInput] = useState('');
  const [model, setModel] = useState('openrouter/free');
  const [models, setModels] = useState<ModelOption[]>([{ id: 'openrouter/free', name: 'Automático grátis', context_length: null }]);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingModels, setLoadingModels] = useState(true);
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [sources, setSources] = useState<SearchResult[]>([]);
  const [fixedMemory, setFixedMemory] = useState('');
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [accessRequired, setAccessRequired] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [gatePassword, setGatePassword] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeChat = useMemo(() => chats.find((chat) => chat.id === activeId) ?? chats[0] ?? FIRST_CHAT, [chats, activeId]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed.chats) && parsed.chats.length) setChats(parsed.chats);
        if (typeof parsed.activeId === 'string') setActiveId(parsed.activeId);
        if (typeof parsed.fixedMemory === 'string') setFixedMemory(parsed.fixedMemory);
      }
    } catch {
      setNotice('Não consegui ler o histórico salvo neste navegador.');
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ chats, activeId, fixedMemory }));
  }, [chats, activeId, fixedMemory, hydrated]);

  useEffect(() => {
    let alive = true;
    fetch('/api/access')
      .then((response) => response.json())
      .then(async (data) => {
        if (!alive) return;
        setAccessRequired(Boolean(data.required));
        if (!data.required) {
          setUnlocked(true);
          return;
        }
        const savedPassword = sessionStorage.getItem('arabio-ai-access') || '';
        if (!savedPassword) return;
        const check = await fetch('/api/access', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: savedPassword }),
        });
        if (check.ok && alive) { setGatePassword(savedPassword); setUnlocked(true); }
        else sessionStorage.removeItem('arabio-ai-access');
      })
      .catch(() => alive && setNotice('Não consegui verificar o acesso ao aplicativo.'));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    let alive = true;
    fetch('/api/models', { headers: gatePassword ? { 'x-app-password': gatePassword } : {} })
      .then((response) => response.json())
      .then((data) => {
        if (!alive) return;
        setApiConfigured(Boolean(data.configured));
        if (Array.isArray(data.models) && data.models.length) {
          setModels(data.models);
          setModel((current) => data.models.some((option: ModelOption) => option.id === current) ? current : data.models[0].id);
        }
      })
      .catch(() => alive && setApiConfigured(false))
      .finally(() => alive && setLoadingModels(false));
    return () => { alive = false; };
  }, [unlocked, gatePassword]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChat.messages, loading]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function updateActiveChat(updater: (chat: ChatSession) => ChatSession) {
    setChats((current) => current.map((chat) => chat.id === activeId ? updater(chat) : chat));
  }

  function createChat() {
    const chat: ChatSession = { id: makeId(), title: 'Nova conversa', messages: [], summary: '', updatedAt: Date.now() };
    setChats((current) => [chat, ...current]);
    setActiveId(chat.id);
    setSources([]);
    setInput('');
    setSidebarOpen(false);
  }

  function removeChat(id: string) {
    const remaining = chats.filter((chat) => chat.id !== id);
    const next = remaining.length ? remaining : [{ ...FIRST_CHAT, id: makeId(), updatedAt: Date.now() }];
    setChats(next);
    if (activeId === id) setActiveId(next[0].id);
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    if (!unlocked) { setNotice('Desbloqueie o aplicativo para conversar.'); return; }
    if (!apiConfigured) {
      setNotice('Falta configurar a chave gratuita do OpenRouter no servidor. Veja o guia de publicação.');
      return;
    }

    const userMessage: ChatMessage = { id: makeId(), role: 'user', content: text };
    const previousMessages = activeChat.messages;
    const nextMessages = [...previousMessages, userMessage];
    const nextTitle = previousMessages.length === 0 ? text.slice(0, 42) : activeChat.title;
    setInput('');
    setSources([]);
    setLoading(true);
    updateActiveChat((chat) => ({ ...chat, title: nextTitle, messages: [...chat.messages, userMessage], updatedAt: Date.now() }));

    try {
      let research = '';
      if (searchEnabled) {
        const searchResponse = await fetch(`/api/search?q=${encodeURIComponent(text)}`, { headers: gatePassword ? { 'x-app-password': gatePassword } : {} });
        const searchData = await searchResponse.json();
        if (searchResponse.ok && Array.isArray(searchData.results)) {
          setSources(searchData.results);
          research = searchData.results.map((item: SearchResult) => `${item.title}\n${item.extract}\nFonte: ${item.url}`).join('\n\n');
        } else if (searchData.error) {
          setNotice(`Pesquisa: ${searchData.error}`);
        }
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(gatePassword ? { 'x-app-password': gatePassword } : {}) },
        body: JSON.stringify({
          model,
          messages: nextMessages.slice(-24).map(({ role, content }) => ({ role, content })),
          memory: [fixedMemory, activeChat.summary].filter(Boolean).join('\n\n'),
          research,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'A IA não conseguiu responder.');
      const assistantMessage: ChatMessage = { id: makeId(), role: 'assistant', content: data.answer };
      updateActiveChat((chat) => ({ ...chat, messages: [...chat.messages, assistantMessage], updatedAt: Date.now() }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro de conexão.';
      const assistantMessage: ChatMessage = { id: makeId(), role: 'assistant', content: `Deu ruim aqui: ${errorMessage}` };
      updateActiveChat((chat) => ({ ...chat, messages: [...chat.messages, assistantMessage], updatedAt: Date.now() }));
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  async function unlockApp(event: FormEvent) {
    event.preventDefault();
    try {
      const response = await fetch('/api/access', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Senha incorreta.');
      sessionStorage.setItem('arabio-ai-access', passwordInput);
      setGatePassword(passwordInput);
      setUnlocked(true);
      setPasswordInput('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Não consegui liberar o acesso.');
    }
  }

  async function summarizeMemory() {
    if (!activeChat.messages.length || summarizing) return;
    setSummarizing(true);
    try {
      const response = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(gatePassword ? { 'x-app-password': gatePassword } : {}) },
        body: JSON.stringify({
          previous: activeChat.summary,
          messages: activeChat.messages.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não consegui resumir.');
      updateActiveChat((chat) => ({ ...chat, summary: data.summary }));
      setNotice('Memória desta conversa atualizada.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Falha ao atualizar a memória.');
    } finally {
      setSummarizing(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark"><Sparkles size={20} /></div>
          <div><div className="brand-name">arabio<span>ai</span></div><div className="brand-subtitle">um caos organizado ✨</div></div>
          <button className="icon-button mobile-close" aria-label="Fechar menu" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </div>

        <button className="new-chat-button" onClick={createChat}><Plus size={17} /> Nova conversa</button>

        <div className="side-label">SUAS CONVERSAS</div>
        <div className="chat-list">
          {chats.slice().sort((a, b) => b.updatedAt - a.updatedAt).map((chat) => (
            <div className={`chat-list-item ${chat.id === activeId ? 'active' : ''}`} key={chat.id}>
              <button className="chat-select" onClick={() => { setActiveId(chat.id); setSidebarOpen(false); setSources([]); }}>
                <MessageCircle size={15} /><span>{chat.title}</span>
              </button>
              <button className="chat-delete" aria-label="Excluir conversa" onClick={() => removeChat(chat.id)}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        <div className="sidebar-spacer" />
        <button className="memory-card" onClick={() => setMemoryOpen(true)}>
          <div className="memory-icon"><Brain size={18} /></div>
          <div className="memory-copy"><strong>Memória da IA</strong><span>{fixedMemory.trim() || activeChat.summary ? 'Informações salvas' : 'Ensine coisas sobre você'}</span></div>
          <Settings2 size={16} className="memory-settings" />
        </button>
        <div className="sidebar-footer"><span className="online-dot" /> Pronta pra conversar <span>v1.0</span></div>
      </aside>

      {sidebarOpen && <button aria-label="Fechar menu" className="sidebar-scrim" onClick={() => setSidebarOpen(false)} />}

      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button>
            <div className="status-pill"><span className="online-dot" /> Arabio AI <span className="status-divider">/</span> <span className="status-caption">sua parceira de ideias</span></div>
          </div>
          <div className="topbar-actions">
            <div className="model-select-wrap">
              <WandSparkles size={15} />
              <select aria-label="Escolher modelo de IA" value={model} onChange={(event) => setModel(event.target.value)}>
                {models.map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}
              </select>
              <ChevronDown size={14} className="select-chevron" />
            </div>
            <button className="icon-button top-settings" aria-label="Configurar memória" onClick={() => setMemoryOpen(true)}><Settings2 size={18} /></button>
          </div>
        </header>

        <div className="chat-area">
          {activeChat.messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-orb"><div className="orb-core"><Bot size={34} /></div><span className="orb-spark spark-one">✦</span><span className="orb-spark spark-two">✧</span><span className="orb-spark spark-three">♡</span></div>
              <div className="welcome-eyebrow"><Sparkles size={13} /> INTELIGÊNCIA ARTIFICIAL, MAS COM PERSONALIDADE</div>
              <h1>Salve, humano.<br /><span>Qual é a boa?</span></h1>
              <p className="welcome-description">Sou fofa, curiosa e um pouquinho debochada. Posso trocar ideia, pesquisar, organizar planos ou questionar suas decisões duvidosas. Com carinho, claro. 💗</p>
              <div className="suggestion-grid">
                <button onClick={() => setInput('Me ajuda a criar um projeto que possa virar renda')}><span className="suggestion-icon lilac"><WandSparkles size={17} /></span><span><strong>Crie algo comigo</strong><small>Ideias, projetos e planos</small></span></button>
                <button onClick={() => { setSearchEnabled(true); setInput('Pesquise as novidades de inteligência artificial'); }}><span className="suggestion-icon mint"><Compass size={17} /></span><span><strong>Investigue um assunto</strong><small>Pesquisa e explicações</small></span></button>
                <button onClick={() => setInput('Quero organizar minha vida e minhas metas')}><span className="suggestion-icon peach"><Brain size={17} /></span><span><strong>Organize minhas ideias</strong><small>Metas, rotina e decisões</small></span></button>
                <button onClick={() => setInput('Me explica uma coisa difícil de um jeito simples')}><span className="suggestion-icon pink"><Heart size={17} /></span><span><strong>Me ensina alguma coisa</strong><small>Sem palestra chata, por favor</small></span></button>
              </div>
              <div className="free-note"><Database size={13} /> Memória local ativada <span>·</span> Modelos gratuitos disponíveis</div>
            </div>
          ) : (
            <div className="messages-wrap">
              {activeChat.messages.map((message) => (
                <article className={`message-row ${message.role}`} key={message.id}>
                  {message.role === 'assistant' && <div className="message-avatar"><Sparkles size={16} /></div>}
                  <div className={`message-bubble ${message.role}`}>
                    {message.role === 'assistant' && <div className="message-name">Arabio AI</div>}
                    <div className="message-text">{message.content}</div>
                  </div>
                  {message.role === 'user' && <div className="user-avatar">Você</div>}
                </article>
              ))}
              {loading && <div className="message-row assistant"><div className="message-avatar"><Sparkles size={16} /></div><div className="typing-bubble"><span /><span /><span /><small>pensando numa resposta decente...</small></div></div>}
              {sources.length > 0 && <div className="sources-box"><div className="sources-title"><Globe2 size={14} /> Referências consultadas</div>{sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>)}</div>}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-zone">
          {activeChat.messages.length > 0 && <div className="composer-tools"><button className={`tool-chip ${searchEnabled ? 'selected' : ''}`} onClick={() => setSearchEnabled((value) => !value)}><Search size={14} /> Pesquisa externa <span>{searchEnabled ? 'ativada' : 'desativada'}</span></button><button className="tool-chip" onClick={summarizeMemory} disabled={summarizing || !activeChat.messages.length}><Brain size={14} /> {summarizing ? 'Salvando contexto...' : 'Guardar contexto'}</button></div>}
          <form className="composer" onSubmit={sendMessage}>
            <textarea ref={textareaRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder="Manda a braba..." rows={1} disabled={loading} />
            <div className="composer-bottom"><div className="composer-hint">Enter para enviar <span>·</span> Shift + Enter para pular linha</div><button className="send-button" type="submit" disabled={!input.trim() || loading}><Send size={17} /></button></div>
          </form>
          <div className="disclaimer">A IA pode errar. Confira informações importantes antes de tomar decisões. E não, ela não tem bilhões de tokens infinitos. 😅</div>
        </div>
      </section>

      {memoryOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setMemoryOpen(false); }}>
          <section className="memory-modal">
            <div className="modal-heading"><div className="memory-icon large"><Brain size={20} /></div><button className="icon-button" aria-label="Fechar" onClick={() => setMemoryOpen(false)}><X size={18} /></button></div>
            <h2>Memória da Arabio AI</h2>
            <p>Salve informações que devem continuar disponíveis nas próximas conversas deste navegador. Não coloque senhas ou dados sensíveis aqui.</p>
            <label htmlFor="memory-text">MEMÓRIAS FIXAS</label>
            <textarea id="memory-text" className="memory-textarea" value={fixedMemory} onChange={(event) => setFixedMemory(event.target.value)} placeholder="Ex.: prefiro respostas diretas, estou estudando programação, meu projeto atual é..." />
            <div className="memory-info"><Database size={14} /> Salvo somente neste navegador, neste dispositivo.</div>
            <button className="save-memory-button" onClick={() => { setMemoryOpen(false); setNotice('Memória salva neste navegador.'); }}>Salvar memória <Check size={16} /></button>
          </section>
        </div>
      )}

      {accessRequired && !unlocked && <div className="gate-screen"><form className="gate-card" onSubmit={unlockApp}><div className="brand-mark gate-mark"><Sparkles size={21} /></div><h1>Arabio AI</h1><p>Esse cantinho tem senha. Digita a senha de acesso pra entrar.</p><input type="password" value={passwordInput} onChange={(event) => setPasswordInput(event.target.value)} placeholder="Senha de acesso" autoComplete="current-password" /><button type="submit" disabled={!passwordInput.trim()}>Entrar <Send size={15} /></button></form></div>}
      {apiConfigured === false && unlocked && <div className="setup-banner"><CircleHelp size={17} /><span>Falta configurar <code>OPENROUTER_API_KEY</code> no servidor para ativar as respostas.</span></div>}
      {loadingModels && <div className="loading-indicator">Carregando modelos...</div>}
      {notice && <div className="toast-message">{notice}</div>}
    </main>
  );
}
