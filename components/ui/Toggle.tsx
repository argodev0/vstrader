'use client';

import { useState } from 'react';

interface ToggleProps {
  options: string[];
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export function Toggle({ options, value, onChange, className = '' }: Readonly<ToggleProps>) {
  const [selected, setSelected] = useState(value || options[0]);
  
  const handleChange = (option: string) => {
    setSelected(option);
    onChange?.(option);
  };
  
  return (
    <div className={`flex bg-slate-950 border border-slate-800 rounded-xl p-1 ${className}`}>
      {options.map((option) => (
        <button
          key={option}
          onClick={() => handleChange(option)}
          className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${
            selected === option
              ? 'bg-blue-600 text-white shadow-lg'
              : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
