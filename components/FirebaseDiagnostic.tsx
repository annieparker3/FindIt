import React from 'react';

export interface FirebaseError {
  code: string;
  message: string;
}

interface FirebaseDiagnosticProps {
  error: FirebaseError | null;
  onClear: () => void;
}

const FirebaseDiagnostic: React.FC<FirebaseDiagnosticProps> = ({ error, onClear }) => {
  if (!error) return null;

  // Design Theory:
  // Since configuration errors are critical but technical, 
  // we use a "Diagnostic Hub" aesthetic to provide clarity over alarm.
  
  const getGuide = (code: string) => {
    switch (code) {
      case 'failed-precondition':
        return {
          title: 'Database Index Required',
          icon: '📊',
          steps: [
            'Go to your Firebase Console.',
            'Navigate to Build > Cloud Firestore > Indexes.',
            'If you see a "Create Index" link in your browser console, click it.',
            'Otherwise, ensure you have a composite index for: Item participants (array) + updatedAt (desc).'
          ]
        };
      case 'permission-denied':
        return {
          title: 'Security Rules Issue',
          icon: '🛡️',
          steps: [
            'Check your Firestore Rules in the Firebase Console.',
            'Ensure you have allowed read/write access for authenticated users.',
            'Make sure you are actually signed in to the app.'
          ]
        };
      case 'unauthenticated':
        return {
          title: 'Authentication Missing',
          icon: '👤',
          steps: [
            'Your session might have expired.',
            'Try signing out and signing back in.',
            'Ensure Email/Password provider is enabled in Firebase Console.'
          ]
        };
      case 'unavailable':
        return {
          title: 'Connection Lost',
          icon: '🌐',
          steps: [
            'Check your internet connection.',
            'Verify that the Firebase SDK has successfully initialized.',
            'Cloud Firestore might be experiencing temporary downtime.'
          ]
        };
      default:
        return {
          title: 'Firebase Configuration Error',
          icon: '⚙️',
          steps: [
            'A low-level Firebase error occurred.',
            error.message,
            'Check your .env keys and Firebase Project settings.'
          ]
        };
    }
  };

  const guide = getGuide(error.code);

  return (
    <div className="fixed bottom-24 right-8 z-[200] w-full max-w-sm animate-slide-up">
      <div className="bg-surface-raised/90 backdrop-blur-xl border border-brand-cyan/30 rounded-2xl p-6 shadow-[0_0_50px_-10px_rgba(34,211,238,0.3)] relative overflow-hidden group">
        
        {/* Animated Background Subtle Glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-cyan/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-brand-cyan/20 transition-all duration-700"></div>

        <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
                <span className="text-2xl">{guide.icon}</span>
                <div>
                    <h3 className="text-white font-bold text-sm tracking-tight">{guide.title}</h3>
                    <p className="text-[10px] text-brand-cyan font-mono uppercase tracking-wider">{error.code}</p>
                </div>
            </div>
            <button 
                onClick={onClear}
                className="text-text-muted hover:text-white transition-colors"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
        </div>

        <div className="space-y-3 bg-black/20 rounded-xl p-4 border border-white/5">
            {guide.steps.map((step, idx) => (
                <div key={idx} className="flex gap-3 items-start">
                    <span className="text-[10px] font-bold text-brand-cyan mt-1 px-1.5 py-0.5 rounded bg-brand-cyan/10 shrink-0">{idx + 1}</span>
                    <p className="text-xs text-text-secondary leading-relaxed">{step}</p>
                </div>
            ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
            <span className="text-[9px] text-text-muted italic">See browser console for more details</span>
            <button 
                onClick={onClear}
                className="text-[10px] font-bold text-brand-cyan hover:underline uppercase tracking-widest"
            >
                Dismiss
            </button>
        </div>
      </div>
    </div>
  );
};

export default FirebaseDiagnostic;
