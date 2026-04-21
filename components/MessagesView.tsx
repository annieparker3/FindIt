import React, { useState, useRef, useEffect } from 'react';
import { Conversation, DirectMessage } from '../types';
import { 
  subscribeToConversations, 
  subscribeToMessages,
  sendConversationMessage
} from '../services/firebaseService';
import { FirebaseError } from './FirebaseDiagnostic';

const formatTime = (isoDate: string) =>
  new Date(isoDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const formatRelative = (isoDate: string) => {
  const mins = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
};

interface MessagesViewProps {
  selectedConversationId?: string | null;
  onConversationViewed?: () => void;
  onDiagnosticError?: (err: FirebaseError) => void;
}

const MessagesView: React.FC<MessagesViewProps> = ({ 
  selectedConversationId, 
  onConversationViewed,
  onDiagnosticError
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentMessages, setCurrentMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToConversations((convs) => {
      setConversations(convs);
      setLoading(false);
      if (!selectedId && convs.length > 0 && !selectedConversationId) {
        setSelectedId(convs[0].id);
      }
    }, (err) => {
        if (err.code === 'failed-precondition' || err.code === 'permission-denied') {
            onDiagnosticError?.(err);
        }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!selectedConversationId) return;
    setSelectedId(selectedConversationId);
    onConversationViewed?.();
  }, [selectedConversationId, onConversationViewed]);

  useEffect(() => {
    if (!selectedId) return;

    const unsubscribe = subscribeToMessages(selectedId, (msgs) => {
      setCurrentMessages(msgs);
    }, (err) => {
        if (err.code === 'failed-precondition' || err.code === 'permission-denied') {
            onDiagnosticError?.(err);
        }
    });

    return () => unsubscribe();
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedId) return;

    const text = inputText.trim();
    setInputText('');

    try {
      await sendConversationMessage(selectedId, text);
    } catch (error) {
      console.error('Failed to send message', error);
    }
  };

  const activeConversation = selectedId ? conversations.find(c => c.id === selectedId) : null;

  return (
    <div className="h-[calc(100vh-140px)] flex gap-6 animate-fade-in pb-4">
      {/* List Column */}
      <div className={`w-full md:w-80 lg:w-96 bg-surface-raised rounded-xl border border-white/5 flex flex-col overflow-hidden ${selectedId ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-white/5">
            <h2 className="font-bold text-lg text-white">Inbox</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {conversations.map(conv => (
                <button
                    key={conv.id}
                    onClick={() => setSelectedId(conv.id)}
                    className={`w-full text-left p-3 rounded-lg transition-all border ${
                        selectedId === conv.id 
                        ? 'bg-surface-highlight border-white/5' 
                        : 'hover:bg-white/5 border-transparent'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 rounded-full bg-gray-800 overflow-hidden shrink-0 ring-1 ring-white/10">
                            <div className="w-full h-full flex items-center justify-center text-[11px] uppercase text-gray-300 font-bold">
                              {conv.itemTitle.slice(0, 2)}
                            </div>
                            {conv.unread && <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-brand-primary rounded-full border-2 border-surface-raised"></span>}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline mb-0.5">
                                <h3 className={`font-medium text-sm truncate ${selectedId === conv.id ? 'text-white' : 'text-text-primary'}`}>{conv.otherUser}</h3>
                                <span className="text-[10px] text-text-muted ml-2">{formatRelative(conv.updatedAt)}</span>
                            </div>
                            <p className="text-xs text-text-muted truncate mb-0.5 font-medium">{conv.itemTitle}</p>
                            <p className={`text-xs truncate ${conv.unread ? 'text-white font-medium' : 'text-text-muted opacity-70'}`}>
                                {conv.lastMessage || 'No messages yet'}
                            </p>
                        </div>
                    </div>
                </button>
            ))}
        </div>
      </div>

      {/* Chat Column */}
      <div className={`flex-1 bg-surface-raised rounded-xl border border-white/5 flex-col overflow-hidden shadow-2xl ${selectedId ? 'flex' : 'hidden md:flex'}`}>
        {activeConversation ? (
            <>
                {/* Chat Header */}
                <div className="px-6 py-4 border-b border-white/5 bg-surface-highlight/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setSelectedId(null)} className="md:hidden text-text-muted hover:text-white">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                        </button>
                        <div className="flex items-center gap-3">
                             <div className="w-9 h-9 rounded-full bg-gray-800 overflow-hidden shrink-0 ring-1 ring-white/10">
                                <div className="w-full h-full flex items-center justify-center text-xs uppercase text-gray-300 font-bold">
                                  {activeConversation.itemTitle.slice(0, 2)}
                                </div>
                            </div>
                            <div>
                                <h2 className="font-bold text-white text-sm">{activeConversation.otherUser}</h2>
                                <p className="text-xs text-text-muted">Regarding <span className="text-brand-primary">{activeConversation.itemTitle}</span></p>
                            </div>
                        </div>
                    </div>
                    {activeConversation.status === 'resolved' && (
                         <span className="bg-emerald-500/10 text-emerald-500 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20">Resolved</span>
                    )}
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-surface-base/50">
                    {currentMessages.map((msg, index) => {
                        const isMe = msg.sender === 'me';
                        const showTime = index === currentMessages.length - 1 || currentMessages[index + 1]?.sender !== msg.sender;
                        
                        return (
                            <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                <div 
                                    className={`max-w-[85%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                                        isMe 
                                        ? 'bg-brand-primary text-black font-medium rounded-br-sm' 
                                        : 'bg-surface-highlight text-gray-200 rounded-bl-sm border border-white/5'
                                    }`}
                                >
                                    {msg.text}
                                </div>
                                {showTime && (
                                    <span className={`text-[10px] text-text-muted mt-1.5 ${isMe ? 'mr-1' : 'ml-1'}`}>
                                        {formatTime(msg.createdAt)}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 bg-surface-raised border-t border-white/5">
                    <form onSubmit={handleSendMessage} className="relative max-w-4xl mx-auto">
                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder={activeConversation.status === 'resolved' ? "Conversation is closed" : "Message..."}
                            disabled={activeConversation.status === 'resolved'}
                            className="w-full bg-surface-base border border-white/10 rounded-full pl-5 pr-12 py-3 text-white placeholder-text-muted focus:outline-none focus:border-brand-primary/50 focus:ring-1 focus:ring-brand-primary/50 transition-all disabled:opacity-50 text-sm"
                        />
                        <button
                            type="submit"
                            disabled={!inputText.trim() || activeConversation.status === 'resolved'}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-brand-primary hover:bg-brand-primary/10 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                        </button>
                    </form>
                </div>
            </>
        ) : (
            <div className="flex flex-col items-center justify-center h-full text-text-muted">
                <div className="w-20 h-20 rounded-full bg-surface-highlight flex items-center justify-center mb-6 border border-white/5">
                    <svg className="w-8 h-8 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                </div>
                <p className="text-base font-medium text-white mb-1">Your Inbox</p>
                <p className="text-sm">{loading ? 'Loading conversations...' : 'Open an item card to start a real conversation'}</p>
            </div>
        )}
      </div>
    </div>
  );
};

export default MessagesView;