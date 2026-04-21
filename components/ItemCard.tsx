import React from 'react';
import { Item, ItemStatus } from '../types';

interface ItemCardProps {
  item: Item;
  onAction: (id: string) => void;
  currentUserId?: string;
}

const ItemCard: React.FC<ItemCardProps> = ({ item, onAction, currentUserId }) => {
  const isLost = item.status === ItemStatus.LOST;
  const isOwnPost = currentUserId && item.createdBy === currentUserId;
  
  // Design Theory:
  // Lost = Purple (Mystery, searching, calm urgency)
  // Found = Cyan (Discovery, clarity, action)
  
  const theme = isLost ? {
    badge: 'bg-brand-purple/10 text-brand-purple border-brand-purple/20',
    btn: 'bg-brand-purple/10 text-brand-purple hover:bg-brand-purple hover:text-white',
    btnLabel: 'I Found This!',
    glow: 'group-hover:shadow-brand-purple/20',
    accent: 'from-brand-purple/50'
  } : {
    badge: 'bg-brand-cyan/10 text-brand-cyan border-brand-cyan/20',
    btn: 'bg-brand-cyan/10 text-brand-cyan hover:bg-brand-cyan hover:text-black',
    btnLabel: 'Is this yours?',
    glow: 'group-hover:shadow-brand-cyan/20',
    accent: 'from-brand-cyan/50'
  };

  return (
    <div className={`group relative flex flex-col bg-surface-raised rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border border-white/5 ${theme.glow}`}>
      
      {/* Image Container */}
      <div className="relative aspect-[4/3] w-full bg-surface-highlight overflow-hidden">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-90 group-hover:opacity-100"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-base to-surface-highlight text-gray-300 text-xs font-bold uppercase tracking-widest">
            {item.category}
          </div>
        )}
        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-surface-raised via-transparent to-transparent opacity-90"></div>
        
        <div className={`absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border ${theme.badge} shadow-lg`}>
            {item.status}
        </div>
        
        <div className="absolute bottom-3 right-3 text-[10px] font-mono bg-black/60 backdrop-blur-sm text-white px-2 py-0.5 rounded border border-white/10">
            {item.date}
        </div>
      </div>
      
      {/* Content */}
      <div className="flex flex-col flex-1 p-5 pt-3 relative">
        {/* Top accent line */}
        <div className={`absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r ${theme.accent} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>

        <div className="mb-3">
            <h3 className="text-base font-bold text-white leading-tight mb-1.5">{item.title}</h3>
            <p className="text-text-secondary text-xs leading-relaxed line-clamp-2">
                {item.description}
            </p>
        </div>
        
        <div className="mt-auto space-y-4">
          {/* Location Chip */}
          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            <span className="truncate">{item.location}</span>
          </div>

          {/* Action Button */}
          {isOwnPost ? (
              <div className="w-full py-2.5 rounded-xl text-xs font-bold text-center text-text-muted bg-surface-highlight/50 border border-white/5">
                  📌 Your Post
              </div>
          ) : (
              <button 
                  onClick={() => onAction(item.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all duration-200 active:scale-[0.98] ${theme.btn}`}
              >
                  {theme.btnLabel}
              </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ItemCard;