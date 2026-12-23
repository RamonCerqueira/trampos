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
  dark?: boolean;
}

export function PasswordInput({
  label,
  placeholder,
  register,
  error,
  value = '',
  showStrength = false,
  dark = false,
}: PasswordInputProps) {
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
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-amber-400', 'bg-[#16C784]', 'bg-[#54F5B0]'];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between ml-1">
        <label
          className={clsx(
            'text-xs font-bold uppercase tracking-wider',
            dark ? 'text-[#CBD5E1]' : 'text-gray-700'
          )}
        >
          {label}
        </label>
      </div>
      <div className="relative group">
        <Lock
          className={clsx(
            'absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors',
            dark
              ? 'text-[#8290A5] group-focus-within:text-[#16C784]'
              : 'text-gray-400 group-focus-within:text-emerald-600'
          )}
        />
        <input
          {...register}
          type={showPassword ? 'text' : 'password'}
          placeholder={placeholder || '••••••••'}
          className={clsx(
            'w-full h-12 pl-11 pr-11 rounded-xl border outline-none transition-all text-sm',
            dark
              ? error
                ? 'bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] border-red-500/60 focus:ring-2 focus:ring-red-500/20'
                : 'bg-[#091321] text-[#F5F8FC] placeholder:text-[#64748B] border-white/10 focus:border-[#16C784] focus:ring-2 focus:ring-[#16C784]/20'
              : error
                ? 'bg-white border-red-300 focus:ring-4 focus:ring-red-50'
                : 'bg-white border-gray-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50'
          )}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className={clsx(
            'absolute right-4 top-1/2 -translate-y-1/2 transition-colors',
            dark ? 'text-[#8290A5] hover:text-[#F5F8FC]' : 'text-gray-400 hover:text-gray-600'
          )}
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {showStrength && value.length > 0 && (
        <div className="space-y-1.5 ml-1 pt-0.5">
          <div className="flex gap-1.5 h-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={clsx(
                  'flex-1 rounded-full transition-all duration-300',
                  strength >= step ? strengthColors[strength] : dark ? 'bg-white/10' : 'bg-gray-100'
                )}
              />
            ))}
          </div>
          <div className="flex items-center justify-between">
            <p
              className={clsx(
                'text-[10px] font-bold uppercase tracking-widest',
                strength >= 3 ? 'text-[#54F5B0]' : dark ? 'text-[#8290A5]' : 'text-zinc-400'
              )}
            >
              Força: {strengthLabels[strength]}
            </p>
            {strength >= 3 && <ShieldCheck className="h-3.5 w-3.5 text-[#16C784]" />}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-400 ml-1 flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
