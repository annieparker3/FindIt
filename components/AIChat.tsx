import React, { useState, useRef, useEffect } from 'react';
import { AIMode, ChatMessage } from '../types';
import { sendChatMessage, searchGrounding, mapsGrounding } from '../services/geminiService';

const AIChat: React.FC = () => {
  const [mode, setMode] = useState<AIMode>(AIMode.CHAT);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      content: "Hey there. I'm connected to the campus grid. Need help finding something or checking a location?",
      timestamp: Date.now()
    }
  ]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    inputRef.current?.focus();
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      let responseText = '';
      let sources: { title: string; uri: string }[] = [];

      if (mode === AIMode.CHAT) {
        responseText = await sendChatMessage(messages, userMsg.content);
      } else if (mode === AIMode.SEARCH) {
        const result = await searchGrounding(userMsg.content);
        responseText = result.text;
        sources = result.sources;
      } else if (mode === AIMode.MAPS) {
        let loc = undefined;
        if (navigator.geolocation) {
             try {
                 const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                     navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 });
                 });
                 loc = { lat: position.coords.latitude, lng: position.coords.longitude };
             } catch (e) {
                 // Ignore quietly
             }
        }
        const result = await mapsGrounding(userMsg.content, loc);
        responseText = result.text;
        sources = result.sources;
      }

      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: responseText,
        timestamp: Date.now(),
        sources: sources
      };

      setMessages(prev => [...prev, modelMsg]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        content: "Lost connection to the node. Try again in a sec.",
        timestamp: Date.now()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface-raised rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
      
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex justify-between items-center bg-surface-base/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-cyan to-brand-purple flex items-center justify-center text-white font-bold shadow-lg shadow-brand-purple/20">
                AI
            </div>
            <div>
                <span className="font-bold text-sm text-white block">Assistant</span>
                <span className="text-[10px] text-brand-cyan flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-cyan animate-pulse"></span>
                    Online
                </span>
            </div>
        </div>
        
        {/* Mode Switcher Pills */}
        <div className="flex bg-surface-highlight/50 p-1 rounded-xl">
          {[
            { id: AIMode.CHAT, label: 'Chat' },
            { id: AIMode.SEARCH, label: 'Web' },
            { id: AIMode.MAPS, label: 'Maps' }
          ].map((m) => (
             <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  mode === m.id 
                    ? 'bg-white text-black shadow-sm' 
                    : 'text-text-muted hover:text-white hover:bg-white/5'
                }`}
             >
               {m.label}
             </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
              msg.role === 'user' 
                ? 'bg-gradient-to-br from-brand-cyan to-blue-500 text-black font-medium rounded-br-none shadow-[0_4px_15px_rgba(34,211,238,0.2)]' 
                : 'text-text-primary bg-surface-base border border-white/5 rounded-bl-none'
            }`}>
              <div className="whitespace-pre-wrap">{msg.content}</div>
              
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap gap-2">
                    {msg.sources.map((source, idx) => (
                      <a 
                        key={idx}
                        href={source.uri} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-surface-highlight hover:bg-white/10 rounded-lg text-xs text-brand-cyan transition-colors"
                      >
                        <span className="truncate max-w-[150px]">{source.title}</span> ↗
                      </a>
                    ))}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {loading && (
            <div className="flex justify-start">
                 <div className="bg-surface-base border border-white/5 px-4 py-3 rounded-2xl rounded-bl-none flex gap-1">
                    <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce delay-75"></span>
                    <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce delay-150"></span>
                 </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 pt-0">
        <div className="relative group">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === AIMode.CHAT ? "Ask anything..." :
              mode === AIMode.SEARCH ? "Search the web..." :
              "Search locations..."
            }
            className="w-full bg-surface-highlight/30 border border-white/10 rounded-2xl pl-5 pr-12 py-4 text-white placeholder-text-muted text-sm focus:outline-none focus:border-brand-cyan/50 focus:bg-surface-highlight/50 transition-all shadow-sm"
          />
          <button 
            onClick={handleSend}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white/5 hover:bg-brand-cyan hover:text-black rounded-xl text-text-muted transition-all"
          >
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChat;