import React from 'react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

export type ViewState = 'feed' | 'stats' | 'messages' | 'ai';

interface NavbarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const NavButton = ({ 
  isActive, 
  label, 
  icon, 
  onClick 
}: { 
  isActive: boolean; 
  label: string; 
  icon?: string; 
  onClick: () => void; 
}) => (
  <button 
      onClick={onClick}
      className={`group relative px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
          isActive 
          ? 'text-white bg-white/5' 
          : 'text-text-secondary hover:text-white hover:bg-white/5'
      }`}
  >
      <span className="relative z-10 flex items-center gap-2">
          {icon && <span className={`transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}>{icon}</span>}
          <span className={isActive ? 'bg-gradient-to-r from-brand-cyan to-brand-purple bg-clip-text text-transparent font-bold' : ''}>
            {label}
          </span>
      </span>
      {/* Bottom glow for active state */}
      {isActive && (
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/2 h-[2px] bg-gradient-to-r from-brand-cyan to-brand-purple rounded-full shadow-[0_0_12px_rgba(34,211,238,0.5)]"></span>
      )}
  </button>
);

const Navbar: React.FC<NavbarProps> = ({ currentView, onChangeView }) => {
  return (
    <nav className="fixed top-0 w-full z-40 bg-surface-base/80 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => onChangeView('feed')}>
            {/* Custom Icon: Magnifying Glass + Compass Needle */}
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-cyan to-brand-purple flex items-center justify-center shadow-lg shadow-brand-cyan/20 shrink-0 group-hover:scale-105 transition-transform">
                <svg className="w-6 h-6 text-white drop-shadow-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    {/* Glass Circle */}
                    <circle cx="10" cy="10" r="7" />
                    {/* Handle */}
                    <path d="m20 20-4.3-4.3" />
                    {/* Compass Needle (Filled) */}
                    <path d="M10 7l2 3-2 3-2-3z" fill="white" stroke="none" />
                </svg>
            </div>
            
            <div className="leading-none">
              <h1 className="text-xl font-bold bg-gradient-to-br from-white to-gray-300 bg-clip-text text-transparent tracking-tight">
                FindIt
              </h1>
            </div>
          </div>
          
          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-1">
            <NavButton 
              isActive={currentView === 'feed'} 
              label="Lost & Found" 
              onClick={() => onChangeView('feed')} 
            />
            <NavButton 
              isActive={currentView === 'stats'} 
              label="Campus Pulse" 
              onClick={() => onChangeView('stats')} 
            />
            <NavButton 
              isActive={currentView === 'messages'} 
              label="Inbox" 
              icon="💬"
              onClick={() => onChangeView('messages')} 
            />
            <NavButton 
              isActive={currentView === 'ai'} 
              label="Assistant" 
              icon="✨"
              onClick={() => onChangeView('ai')} 
            />
          </div>

          {/* Mobile and User Actions */}
          <div className="flex items-center gap-2">
              <button 
                onClick={() => signOut(auth)}
                className="hidden md:flex px-4 py-2 rounded-xl text-xs font-bold text-red-400 bg-red-400/10 border border-red-400/20 hover:bg-red-400 hover:text-white transition-all uppercase tracking-widest"
              >
                  Sign Out
              </button>
              
              <div className="md:hidden">
                  <button className="text-white p-2 hover:bg-white/10 rounded-xl transition-colors">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
                  </button>
              </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;