import React, { useState } from 'react';
import { Item, ItemStatus, Category } from '../types';

interface ReportItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (item: Omit<Item, 'id' | 'date'>) => void;
}

const ReportItemModal: React.FC<ReportItemModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [status, setStatus] = useState<ItemStatus>(ItemStatus.LOST);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>(Category.OTHER);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      description,
      location,
      category,
      status,
      imageUrl: ""
    });
    // Reset
    setTitle('');
    setDescription('');
    setLocation('');
    setCategory(Category.OTHER);
    setStatus(ItemStatus.LOST);
    onClose();
  };

  const isLost = status === ItemStatus.LOST;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-surface-base/90 backdrop-blur-md transition-opacity duration-300" 
        onClick={onClose}
      />
      
      <div className="relative w-full max-w-lg bg-surface-raised border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">
        {/* Simple Header */}
        <div className="px-6 py-5 border-b border-white/5 flex justify-between items-center">
          <h2 className="text-lg font-bold text-white tracking-tight">
            {isLost ? "I lost something" : "I found something"}
          </h2>
          <button onClick={onClose} className="text-text-muted hover:text-white transition-colors">
            Close
          </button>
        </div>

        <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Minimal Context Switcher */}
                <div className="flex gap-4 border-b border-white/5 pb-4">
                     <label className="flex items-center gap-2 cursor-pointer group">
                        <input type="radio" checked={isLost} onChange={() => setStatus(ItemStatus.LOST)} className="hidden" />
                        <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${isLost ? 'border-brand-primary' : 'border-text-muted'}`}>
                            {isLost && <span className="w-2 h-2 rounded-full bg-brand-primary"></span>}
                        </span>
                        <span className={`text-sm font-medium ${isLost ? 'text-white' : 'text-text-muted group-hover:text-text-secondary'}`}>Lost Item</span>
                     </label>
                     <label className="flex items-center gap-2 cursor-pointer group">
                        <input type="radio" checked={!isLost} onChange={() => setStatus(ItemStatus.FOUND)} className="hidden" />
                        <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${!isLost ? 'border-brand-primary' : 'border-text-muted'}`}>
                            {!isLost && <span className="w-2 h-2 rounded-full bg-brand-primary"></span>}
                        </span>
                        <span className={`text-sm font-medium ${!isLost ? 'text-white' : 'text-text-muted group-hover:text-text-secondary'}`}>Found Item</span>
                     </label>
                </div>

                <div className="space-y-5">
                  <div>
                      <label className="block text-sm font-medium text-text-secondary mb-1.5">What is it?</label>
                      <input 
                          required
                          type="text" 
                          value={title}
                          onChange={e => setTitle(e.target.value)}
                          className="w-full bg-surface-base border border-white/10 rounded-lg px-4 py-3 text-white placeholder-text-muted focus:outline-none focus:border-brand-primary/50 transition-all text-sm"
                          placeholder={isLost ? "e.g. Silver MacBook Pro 14" : "e.g. Blue Hydro Flask"}
                      />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className="block text-sm font-medium text-text-secondary mb-1.5">Category</label>
                          <div className="relative">
                            <select 
                                value={category}
                                onChange={e => setCategory(e.target.value as Category)}
                                className="w-full bg-surface-base border border-white/10 rounded-lg px-4 py-3 text-white appearance-none focus:outline-none focus:border-brand-primary/50 transition-all cursor-pointer text-sm"
                            >
                                {Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                            </div>
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-medium text-text-secondary mb-1.5">Where exactly?</label>
                          <input 
                              required
                              type="text" 
                              value={location}
                              onChange={e => setLocation(e.target.value)}
                              className="w-full bg-surface-base border border-white/10 rounded-lg px-4 py-3 text-white placeholder-text-muted focus:outline-none focus:border-brand-primary/50 transition-all text-sm"
                              placeholder="e.g. Library 2nd Floor"
                          />
                      </div>
                  </div>

                  <div>
                      <label className="block text-sm font-medium text-text-secondary mb-1.5">Any unique marks?</label>
                      <textarea 
                          required
                          value={description}
                          onChange={e => setDescription(e.target.value)}
                          className="w-full bg-surface-base border border-white/10 rounded-lg px-4 py-3 text-white placeholder-text-muted focus:outline-none focus:border-brand-primary/50 transition-all h-24 resize-none text-sm leading-relaxed"
                          placeholder="Stickers, scratches, specific color... anything to help identify it."
                      />
                  </div>
                </div>

                <div className="pt-2">
                    <button 
                        type="submit" 
                        className="w-full py-3 rounded-lg font-bold text-black bg-white hover:bg-gray-200 transition-all active:scale-[0.99] text-sm shadow-lg"
                    >
                        Post Alert
                    </button>
                </div>
            </form>
        </div>
      </div>
    </div>
  );
};

export default ReportItemModal;