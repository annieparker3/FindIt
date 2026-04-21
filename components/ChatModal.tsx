import React, { useState, useEffect, useRef } from 'react';
import { DirectMessage, Item, ItemStatus } from '../types';
import {
  ensureConversationForItem,
  fetchConversationMessages,
  sendConversationMessage,
} from '../services/realtimeApi';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: Item | null;
  onResolve: (itemId: string) => Promise<void>;
}

const ChatModal: React.FC<ChatModalProps> = ({ isOpen, onClose, item, onResolve }) => {
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isResolved, setIsResolved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [conversationId, setConversationId] = useState('');

  useEffect(() => {
    if (!isOpen || !item) return;

    setTimeout(() => inputRef.current?.focus(), 100);
    setIsResolved(item.status === ItemStatus.CLAIMED);

    const bootstrap = async () => {
      try {
        const conversation = await ensureConversationForItem(item);
        setConversationId(conversation.id);
        const conversationMessages = await fetchConversationMessages(conversation.id);
        setMessages(conversationMessages);
      } catch (error) {
        console.error("Failed to initialize chat", error);
      }
    };

    bootstrap();
  }, [isOpen, item]);

  useEffect(() => {
    if (!isOpen || !conversationId) return;

    const poll = async () => {
      try {
        const conversationMessages = await fetchConversationMessages(conversationId);
        setMessages(conversationMessages);
      } catch (error) {
        console.error("Failed to refresh messages", error);
      }
    };

    const intervalId = window.setInterval(poll, 3000);
    return () => window.clearInterval(intervalId);
  }, [conversationId, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !conversationId) return;

    const text = inputText.trim();
    setInputText('');

    try {
      await sendConversationMessage(conversationId, text, 'me');
      const conversationMessages = await fetchConversationMessages(conversationId);
      setMessages(conversationMessages);
    } catch (error) {
      console.error("Failed to send message", error);
    }
  };

  const handleResolveClick = async () => {
    if (item) {
        setIsResolved(true);
        await onResolve(item.id);
    }
  };

  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-surface-base/90 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      
      {/* Modal Container */}
      <div className="relative w-full max-w-md h-[600px] flex flex-col bg-surface-raised border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">
        
        {/* Header */}
        <div className="flex flex-col border-b border-white/5 bg-surface-base/50 p-4">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-800 ring-1 ring-white/10">
                        <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-gray-300 uppercase">
                          {item.title.slice(0, 2)}
                        </div>
                    </div>
                    <div>
                        <h3 className="font-semibold text-white text-sm">{item.status === ItemStatus.LOST ? 'Finding: ' : 'Returning: '} {item.title}</h3>
                    </div>
                </div>
                <button onClick={onClose} className="text-text-muted hover:text-white transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
            
            {/* Context Actions */}
            <div className="mt-4 flex justify-end">
                 <button 
                    onClick={handleResolveClick}
                    disabled={isResolved}
                    className={`text-xs font-medium px-3 py-1.5 rounded-md transition-all ${
                        isResolved 
                        ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20' 
                        : 'text-text-secondary hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                >
                    {isResolved ? 'Marked Returned' : 'Mark as Returned'}
                </button>
            </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-surface-base/50">
            {messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}>
                    <div 
                        className={`max-w-[80%] px-3 py-2 rounded-xl text-sm leading-snug ${
                            msg.sender === 'me' 
                            ? 'bg-brand-primary text-white rounded-br-none' 
                            : 'bg-surface-highlight text-text-primary rounded-bl-none border border-white/5'
                        }`}
                    >
                        {msg.text}
                    </div>
                    {/* Only show time if strictly needed, cleaner look */}
                </div>
            ))}
            
            {isResolved && (
                <div className="py-4 text-center">
                    <span className="text-xs text-emerald-500 font-medium">Item returned. Chat archived.</span>
                </div>
            )}
            <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-surface-raised border-t border-white/5">
            <form onSubmit={handleSend} className="relative flex gap-2">
                <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Message..."
                    disabled={isResolved}
                    className="flex-1 bg-surface-highlight/50 border border-white/5 rounded-xl pl-4 pr-4 py-2.5 text-white placeholder-text-muted text-sm focus:outline-none focus:border-white/20 transition-all"
                />
                <button
                    type="submit"
                    disabled={!inputText.trim() || isResolved}
                    className="p-2.5 rounded-xl bg-white text-black hover:bg-gray-200 disabled:opacity-50 disabled:bg-surface-highlight disabled:text-text-muted transition-all"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" /></svg>
                </button>
            </form>
        </div>
      </div>
    </div>
  );
};

export default ChatModal;