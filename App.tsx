import React, { useEffect, useState } from 'react';
import AIChat from './components/AIChat';
import Dashboard from './components/Dashboard';
import ItemCard from './components/ItemCard';
import ReportItemModal from './components/ReportItemModal';
import MessagesView from './components/MessagesView';
import Navbar, { ViewState } from './components/Navbar';
import Auth from './components/Auth';
import FirebaseDiagnostic, { FirebaseError } from './components/FirebaseDiagnostic';
import { Item, ItemStatus } from './types';
import { auth } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  createItem,
  subscribeToItems,
  openConversationForItem,
} from './services/firebaseService';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('feed');
  const [items, setItems] = useState<Item[]>([]);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'ALL' | ItemStatus>('ALL');
  const [loading, setLoading] = useState(true);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [diagnosticError, setDiagnosticError] = useState<FirebaseError | null>(null);

  // Removed loadItems since we now use real-time subscriptions

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!currentUser) return;

    const unsubscribeItems = subscribeToItems((newItems) => {
      setItems(newItems);
      setDiagnosticError(null);
    }, (err) => {
        if (err.code === 'failed-precondition' || err.code === 'permission-denied') {
            setDiagnosticError(err);
        } else {
            showError("Network error. Check connection.");
        }
    });

    return () => unsubscribeItems();
  }, [currentUser]);

  const handleAddItem = async (newItemData: Omit<Item, 'id' | 'date'>) => {
    try {
      await createItem(newItemData);
      setDiagnosticError(null);
    } catch (error: any) {
      if (error.code === 'permission-denied') {
          setDiagnosticError(error);
      } else {
          showError(error.message || 'Failed to create item');
      }
    }
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 4000);
  };

  const handleItemAction = async (itemId: string) => {
    const item = items.find(i => i.id === itemId);
    if (item) {
        try {
          const opener = item.status === ItemStatus.FOUND
            ? `Hi, I think the "${item.title}" you posted might belong to me.`
            : `Hi, I found information about your lost "${item.title}".`;
          const conversation = await openConversationForItem(item.id, opener);
          setSelectedConversationId(conversation.id);
          setCurrentView('messages');
        } catch (error: any) {
          console.error('Failed to open conversation', error);
          if (error.code === 'failed-precondition' || error.code === 'permission-denied') {
              setDiagnosticError(error);
          } else {
              const msg = error?.message || 'Unable to start chat. Please try again.';
              showError(msg);
          }
        }
    }
  };

  const filteredItems = items.filter(item => {
    if (item.status === ItemStatus.CLAIMED) return false;
    if (filterStatus !== 'ALL' && item.status !== filterStatus) return false;
    return true;
  });
  if (loading) {
    return (
      <div className="min-h-screen bg-surface-base flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand-cyan/20 border-t-brand-cyan rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!currentUser) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen font-sans selection:bg-brand-cyan selection:text-black pb-12">
      
      <Navbar currentView={currentView} onChangeView={setCurrentView} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28">
        
        {/* Feed View */}
        {currentView === 'feed' && (
          <div className="animate-slide-up space-y-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-end gap-6">
                <div className="space-y-2">
                    <h2 className="text-4xl font-bold text-white tracking-tight">Campus Feed</h2>
                    <p className="text-text-secondary max-w-lg text-lg">
                        See what's happening around campus. 
                        <span className="text-brand-cyan"> Find what's lost</span> or 
                        <span className="text-brand-purple"> help return it</span>.
                    </p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto items-center">
                    {/* Filter Pills */}
                    <div className="bg-surface-raised p-1.5 rounded-xl border border-white/5 flex shadow-lg">
                        {(['ALL', 'LOST', 'FOUND'] as const).map((status) => (
                             <button
                                key={status}
                                onClick={() => setFilterStatus(status as any)}
                                className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-all ${
                                    filterStatus === status 
                                    ? 'bg-white text-black shadow-sm' 
                                    : 'text-text-muted hover:text-white'
                                }`}
                             >
                                {status === 'ALL' ? 'Everything' : status === 'LOST' ? 'Lost Items' : 'Found Items'}
                             </button>
                        ))}
                    </div>

                    <button 
                        onClick={() => setIsReportModalOpen(true)}
                        className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-brand-cyan to-blue-500 text-black font-bold text-sm shadow-[0_0_20px_-5px_rgba(34,211,238,0.4)] hover:shadow-[0_0_30px_-5px_rgba(34,211,238,0.6)] hover:-translate-y-0.5 transition-all active:scale-95 flex items-center gap-2"
                    >
                        <span>+</span>
                        Create Listing
                    </button>
                </div>
            </div>

            {/* Grid */}
            {loading ? (
                <div className="py-16 text-center text-text-secondary">Loading live feed...</div>
            ) : filteredItems.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {filteredItems.map(item => (
                        <ItemCard key={item.id} item={item} onAction={handleItemAction} currentUserId={currentUser.uid} />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-32 text-center border border-dashed border-white/5 rounded-3xl bg-surface-raised/30">
                    <div className="w-20 h-20 rounded-full bg-surface-raised border border-white/5 flex items-center justify-center mb-6 text-3xl opacity-50 grayscale">
                        🍃
                    </div>
                    <p className="text-xl font-bold text-white mb-2">It's quiet here.</p>
                    <p className="text-text-secondary text-base max-w-sm mx-auto">
                        No items match your current filter. Try checking back later or adjust your search.
                    </p>
                    <button 
                        onClick={() => setFilterStatus('ALL')}
                        className="mt-8 text-brand-cyan font-bold hover:underline"
                    >
                        Clear Filters
                    </button>
                </div>
            )}
          </div>
        )}

        {/* Stats View */}
        {currentView === 'stats' && (
          <div className="animate-slide-up">
              <Dashboard />
          </div>
        )}

        {/* Messages View */}
        {currentView === 'messages' && (
          <div className="animate-slide-up h-full">
              <MessagesView
                selectedConversationId={selectedConversationId}
                onConversationViewed={() => setSelectedConversationId(null)}
                onDiagnosticError={(err) => setDiagnosticError(err)}
              />
          </div>
        )}

        {/* AI Assistant */}
        {currentView === 'ai' && (
          <div className="h-[calc(100vh-160px)] animate-fade-in pb-4">
             <AIChat />
          </div>
        )}
      </main>

      {/* Floating Action Button for AI */}
      {currentView !== 'ai' && (
        <button 
            onClick={() => setCurrentView('ai')}
            className="fixed bottom-8 right-8 w-16 h-16 rounded-full bg-gradient-to-tr from-brand-cyan to-brand-purple border-2 border-white/20 shadow-[0_0_40px_-10px_rgba(192,132,252,0.5)] flex items-center justify-center text-2xl text-white hover:scale-110 hover:rotate-12 transition-all z-40 group"
            title="Open Assistant"
        >
            <span className="group-hover:animate-pulse">✨</span>
        </button>
      )}

      {/* Modals */}
      <ReportItemModal 
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmit={handleAddItem}
      />

      {/* Error Toast */}
      {errorMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] px-6 py-3 bg-red-500/90 backdrop-blur-md text-white text-sm font-medium rounded-xl shadow-2xl border border-red-400/30 animate-slide-up">
          {errorMessage}
        </div>
      )}

      {/* Firebase Diagnostic Guide */}
      <FirebaseDiagnostic 
        error={diagnosticError} 
        onClear={() => setDiagnosticError(null)} 
      />
      
    </div>
  );
};

export default App;