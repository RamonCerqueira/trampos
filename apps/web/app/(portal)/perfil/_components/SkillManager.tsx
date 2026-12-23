'use client';

import { useState } from 'react';
import { Briefcase, Plus, X, Search } from 'lucide-react';
import { clsx } from 'clsx';

interface SkillManagerProps {
  initialSkills: string[];
  isEditing: boolean;
  onSave?: (skills: string[]) => void;
}

export function SkillManager({ initialSkills, isEditing, onSave }: SkillManagerProps) {
  const [skills, setSkills] = useState(initialSkills);
  const [newSkill, setNewSkill] = useState('');

  const addSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      const updated = [...skills, newSkill.trim()];
      setSkills(updated);
      setNewSkill('');
      onSave?.(updated);
    }
  };

  const removeSkill = (skillToRemove: string) => {
    const updated = skills.filter(s => s !== skillToRemove);
    setSkills(updated);
    onSave?.(updated);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Briefcase className="h-6 w-6 text-emerald-500" />
          <h3 className="font-black text-zinc-900 dark:text-zinc-100 text-2xl tracking-tight uppercase">Especialidades</h3>
        </div>
        {isEditing && (
          <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
            {skills.length} Ativas
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-4">
        {skills.map((skill) => (
          <div 
            key={skill}
            className={clsx(
              "px-6 py-3 rounded-2xl flex items-center gap-3 transition-all group",
              "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-black border border-zinc-200 dark:border-zinc-700",
              isEditing && "hover:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/5 cursor-pointer"
            )}
            onClick={() => isEditing && removeSkill(skill)}
          >
            {skill}
            {isEditing && (
              <X className="h-4 w-4 text-zinc-400 group-hover:text-red-500 transition-colors" />
            )}
          </div>
        ))}

        {isEditing && (
          <div className="flex items-center gap-3 bg-white dark:bg-zinc-900 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl px-4 py-2 focus-within:border-emerald-500 transition-all">
            <Search className="h-4 w-4 text-zinc-400" />
            <input 
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addSkill()}
              placeholder="Nova habilidade..."
              className="bg-transparent border-none outline-none text-sm font-bold text-zinc-900 dark:text-white placeholder:text-zinc-500 w-32 md:w-48"
            />
            <button 
              onClick={addSkill}
              className="h-8 w-8 rounded-xl bg-emerald-500 text-zinc-900 flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}

        {!isEditing && skills.length === 0 && (
          <p className="text-zinc-400 italic text-sm font-medium">Nenhuma especialidade listada ainda.</p>
        )}
      </div>
    </div>
  );
}
