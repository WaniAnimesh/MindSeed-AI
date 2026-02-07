import React, { useState, useEffect } from 'react';
import { UserMode, UserGoal, StorySegment, LoadingState } from './types';
import ModeSelector from './components/ModeSelector';
import GoalForm from './components/GoalForm';
import StoryViewer from './components/StoryViewer';
import { generateStoryScript, generateIllustration, generateNarration } from './services/geminiService';
import { APP_NAME, PERSISTENCE_DAYS } from './constants';

const App: React.FC = () => {
  const [mode, setMode] = useState<UserMode | null>(null);
  const [loadingState, setLoadingState] = useState<LoadingState>('idle');
  const [segments, setSegments] = useState<StorySegment[]>([]);
  const [persistenceCount, setPersistenceCount] = useState(0);

  useEffect(() => {
    // Load persistence count
    const count = localStorage.getItem('mindmanifest_streak');
    if (count) setPersistenceCount(parseInt(count, 10));
  }, []);

  const handleGoalSubmit = async (goal: UserGoal) => {
    setLoadingState('generating-text');
    
    try {
      // 1. Generate Script
      const scriptSegments = await generateStoryScript(goal);
      setSegments(scriptSegments);
      
      // 2. Generate Visuals & Audio in parallel (or sequential for simpler error handling)
      // For better UX, we can start showing things as they load, but for simplicity, we load all.
      
      const enrichedSegments = await Promise.all(scriptSegments.map(async (seg) => {
        setLoadingState('generating-visuals');
        const imageUrl = await generateIllustration(seg.imagePrompt, goal.mode);
        
        setLoadingState('generating-audio');
        const audioBase64 = await generateNarration(seg.text, goal.mode);
        
        return {
          ...seg,
          imageUrl,
          audioBase64
        };
      }));

      setSegments(enrichedSegments);
      setLoadingState('complete');
    } catch (error) {
      console.error(error);
      setLoadingState('error');
    }
  };

  const handleSessionComplete = () => {
    const newCount = persistenceCount + 1;
    setPersistenceCount(newCount);
    localStorage.setItem('mindmanifest_streak', newCount.toString());
    setMode(null);
    setLoadingState('idle');
    setSegments([]);
  };

  const renderContent = () => {
    if (loadingState === 'error') {
      return (
        <div className="text-center p-10">
          <h2 className="text-red-500 font-display text-2xl mb-4">Alignment Error</h2>
          <p className="text-gray-400 mb-6">The connection to the infinite intelligence was interrupted. Please try again.</p>
          <button 
            onClick={() => setLoadingState('idle')}
            className="text-gold-500 underline"
          >
            Return to start
          </button>
        </div>
      );
    }

    if (loadingState !== 'idle' && loadingState !== 'complete') {
      return (
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <div className="w-24 h-24 border-4 border-void-800 border-t-gold-500 rounded-full animate-spin mb-8 shadow-[0_0_30px_rgba(212,175,55,0.2)]"></div>
          <h2 className="text-2xl font-display text-gold-400 animate-pulse-slow">
            {loadingState === 'generating-text' && "Consulting Invisible Counselors..."}
            {loadingState === 'generating-visuals' && "Materializing Thought Forms..."}
            {loadingState === 'generating-audio' && "Harmonizing Vibrations..."}
          </h2>
          <p className="text-gray-500 mt-4 font-serif italic">Please wait while we bridge the subconscious.</p>
        </div>
      );
    }

    if (loadingState === 'complete' && segments.length > 0) {
      return <StoryViewer segments={segments} onComplete={handleSessionComplete} />;
    }

    if (mode) {
      return <GoalForm mode={mode} onSubmit={handleGoalSubmit} onBack={() => setMode(null)} />;
    }

    return (
      <div className="flex flex-col items-center animate-fade-in">
        <h1 className="text-5xl md:text-7xl font-display text-transparent bg-clip-text bg-gradient-to-r from-gold-400 to-gold-600 mb-6 tracking-tight text-center">
          {APP_NAME}
        </h1>
        <p className="text-xl text-gray-400 font-serif max-w-2xl text-center mb-12 leading-relaxed">
          "Whatever the mind can conceive and believe, it can achieve."
        </p>
        <ModeSelector onSelect={setMode} />
        
        {persistenceCount > 0 && (
          <div className="mt-16 text-center">
             <p className="text-gray-500 text-sm uppercase tracking-widest mb-2">Persistence Log</p>
             <div className="flex gap-2 justify-center">
                {Array.from({ length: PERSISTENCE_DAYS }).map((_, i) => (
                  <div 
                    key={i} 
                    className={`w-3 h-3 rounded-full ${i < persistenceCount ? 'bg-gold-500 shadow-[0_0_10px_rgba(212,175,55,0.8)]' : 'bg-void-800 border border-white/10'}`}
                  />
                ))}
             </div>
             <p className="text-gold-500 mt-2 font-display">{persistenceCount} / {PERSISTENCE_DAYS} Sessions</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-void-900 text-gray-200 selection:bg-gold-500 selection:text-void-900">
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-mystic-purple/10 via-transparent to-transparent opacity-50" />
      
      <header className="p-6 md:p-10 flex justify-between items-center relative z-10">
        <div className="w-10 h-10 border-2 border-gold-500 rounded-full flex items-center justify-center font-display font-bold text-gold-500">
          M
        </div>
        {mode && (
          <button onClick={() => setMode(null)} className="text-gray-500 hover:text-gold-400 transition-colors text-sm font-serif">
            Restart Session
          </button>
        )}
      </header>

      <main className="container mx-auto px-6 py-10 relative z-10 min-h-[80vh] flex flex-col justify-center">
        {renderContent()}
      </main>

      <footer className="py-6 text-center text-gray-700 text-sm relative z-10">
        <p>Powered by Google Gemini • Inspired by Napoleon Hill</p>
      </footer>
    </div>
  );
};

export default App;