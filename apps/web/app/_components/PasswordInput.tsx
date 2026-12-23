'use client';

import { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';

interface PasswordInputProps {
  label: string;
  placeholder?: string;
  register: any;
  error?: string;
  value?: string;
  showStrength?: boolean;
}

export function PasswordInput({ label, placeholder, register, error, value = '', showStrength = false }: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  const calculateStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  };

  const strength = calculateStrength(value);
  const strengthLabels = ['Muito Fraca', 'Fraca', 'Média', 'Forte', 'Inabalável'];
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-emerald-500', 'bg-emerald-600'];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between ml-1">
        <label className="text-sm font-semibold text-gray-700">{label}</label>
      </div>
      <div className="relative group">
        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-600 transition-colors" />
        <input
          {...register}
          type={showPassword ? 'text' : 'password'}
          placeholder={placeholder || '••••••••'}
          className={clsx(
            "w-full h-12 pl-12 pr-12 rounded-xl border bg-white outline-none transition-all",
            error ? "border-red-300 focus:ring-4 focus:ring-red-50" : "border-gray-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50"
          )}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      
      {showStrength && value.length > 0 && (
        <div className="space-y-2 ml-1">
          <div className="flex gap-1 h-1">
            {[1, 2, 3, 4].map((step) => (
              <div 
                key={step} 
                className={clsx(
                  "flex-1 rounded-full transition-all duration-500",
                  strength >= step ? strengthColors[strength] : "bg-gray-100"
                )}
              />
            ))}
          </div>
          <div className="flex items-center justify-between">
             <p className={clsx(
               "text-[10px] font-black uppercase tracking-widest",
               strength >= 3 ? "text-emerald-600" : "text-zinc-400"
             )}>
               Força: {strengthLabels[strength]}
             </p>
             {strength >= 3 && <ShieldCheck className="h-3 w-3 text-emerald-600" />}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-600 ml-1 flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
}
