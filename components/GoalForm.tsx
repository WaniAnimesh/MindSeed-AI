import React, { useState } from 'react';
import { UserMode, UserGoal } from '../types';
import { Input, TextArea } from './ui/Input';
import Button from './ui/Button';

interface GoalFormProps {
  mode: UserMode;
  onSubmit: (goal: UserGoal) => void;
  onBack: () => void;
}

const GoalForm: React.FC<GoalFormProps> = ({ mode, onSubmit, onBack }) => {
  const [recipientName, setRecipientName] = useState('');
  const [chiefAim, setChiefAim] = useState('');
  const [obstacle, setObstacle] = useState('');
  const [timeline, setTimeline] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      mode,
      recipientName,
      chiefAim,
      obstacle,
      timeline: mode === UserMode.ADULT ? timeline : undefined
    });
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto bg-void-800/50 border border-white/10 p-8 rounded-2xl backdrop-blur-sm animate-fade-in">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-display text-gold-500 mb-2">
          {mode === UserMode.ADULT ? 'The Subconscious Architect' : 'The Story Weaver'}
        </h2>
        <p className="text-gray-400 font-serif italic">
          {mode === UserMode.ADULT 
            ? "Define your Chief Aim with absolute clarity." 
            : "Describe the trait you wish to instill in the child."}
        </p>
      </div>

      <Input 
        label={mode === UserMode.ADULT ? "Your Name" : "Child's Name"}
        value={recipientName}
        onChange={(e) => setRecipientName(e.target.value)}
        placeholder="e.g. John Doe"
        required
      />

      <TextArea 
        label={mode === UserMode.ADULT ? "Definite Chief Aim" : "Desired Trait / Boon"}
        value={chiefAim}
        onChange={(e) => setChiefAim(e.target.value)}
        placeholder={mode === UserMode.ADULT 
          ? "e.g. To accumulate $1M in assets by providing exceptional legal services..." 
          : "e.g. Courage to sleep in their own bed, Kindness to siblings..."}
        required
      />

      <TextArea 
        label={mode === UserMode.ADULT ? "Current Obstacle / Failure" : "Current Fear / Challenge"}
        value={obstacle}
        onChange={(e) => setObstacle(e.target.value)}
        placeholder={mode === UserMode.ADULT 
          ? "e.g. Procrastination, Fear of rejection, Lack of capital..." 
          : "e.g. Scared of the dark, Trouble sharing toys..."}
        required
      />

      {mode === UserMode.ADULT && (
        <Input 
          label="Timeline / Deadline"
          value={timeline}
          onChange={(e) => setTimeline(e.target.value)}
          placeholder="e.g. December 31st, 2025"
          required
        />
      )}

      <div className="flex gap-4 mt-8">
        <Button type="button" variant="secondary" onClick={onBack} className="flex-1">
          Back
        </Button>
        <Button type="submit" className="flex-1">
          {mode === UserMode.ADULT ? 'Manifest Now' : 'Weave Story'}
        </Button>
      </div>
    </form>
  );
};

export default GoalForm;