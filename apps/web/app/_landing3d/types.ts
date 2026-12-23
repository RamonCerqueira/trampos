export type DeviceTier = 'desktop' | 'tablet' | 'mobile' | 'fallback';

export type ActiveSceneId = 'hero' | 'conexao' | 'oportunidade' | 'protecao' | 'conclusao' | 'final';

export interface ScrollExperienceState {
  /** Progresso global da página (0 a 1) */
  progress: number;
  /** Progresso da seção de storytelling (0 a 1) */
  storyProgress: number;
  /** Cena ativa atual */
  activeScene: ActiveSceneId;
  /** Posição normalizada do ponteiro (-1 a 1) */
  pointerX: number;
  pointerY: number;
}
