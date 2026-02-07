import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input: React.FC<InputProps> = ({ label, className = '', ...props }) => (
  <div className="mb-4">
    <label className="block text-gold-400 font-serif text-sm mb-2 opacity-80">{label}</label>
    <input 
      className={`w-full bg-void-800 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 transition-colors ${className}`}
      {...props}
    />
  </div>
);

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
}

export const TextArea: React.FC<TextAreaProps> = ({ label, className = '', ...props }) => (
  <div className="mb-4">
    <label className="block text-gold-400 font-serif text-sm mb-2 opacity-80">{label}</label>
    <textarea 
      className={`w-full bg-void-800 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 transition-colors min-h-[120px] ${className}`}
      {...props}
    />
  </div>
);
