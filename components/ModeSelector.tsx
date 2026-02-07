import React from 'react';
import { UserMode } from '../types';

interface ModeSelectorProps {
  onSelect: (mode: UserMode) => void;
}

const ModeSelector: React.FC<ModeSelectorProps> = ({ onSelect }) => {
  return (
    <div className="flex flex-col md:flex-row gap-6 w-full max-w-4xl mx-auto mt-10">
      {/* Adult Mode Card */}
      <div 
        onClick={() => onSelect(UserMode.ADULT)}
        className="flex-1 bg-void-800 border border-white/5 rounded-xl p-8 cursor-pointer hover:border-gold-500/50 hover:bg-void-800/80 transition-all duration-500 group relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-mystic-purple/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <h3 className="text-2xl font-display text-gold-500 mb-4">Adult Mode</h3>
        <p className="text-gray-400 font-serif mb-6 group-hover:text-gray-300">
          Future-pacing visualization. Define your Definite Chief Aim and let the "Invisible Counselors" guide you through a hyper-realistic manifestation script.
        </p>
        <ul className="text-sm text-gray-500 space-y-2">
          <li>• Wealth Consciousness</li>
          <li>• Career Milestones</li>
          <li>• Stoic Resilience</li>
        </ul>
      </div>

      {/* Child Mode Card */}
      <div 
        onClick={() => onSelect(UserMode.CHILD)}
        className="flex-1 bg-void-800 border border-white/5 rounded-xl p-8 cursor-pointer hover:border-blue-400/50 hover:bg-void-800/80 transition-all duration-500 group relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <h3 className="text-2xl font-display text-blue-300 mb-4">Child Mode</h3>
        <p className="text-gray-400 font-serif mb-6 group-hover:text-gray-300">
          Character building fables. Instill courage, kindness, or persistence through allegorical stories where your child is the hero.
        </p>
        <ul className="text-sm text-gray-500 space-y-2">
          <li>• Overcoming Fears</li>
          <li>• Character Building</li>
          <li>• Latent Talents</li>
        </ul>
      </div>
    </div>
  );
};

export default ModeSelector;