import type { QuestionnaireDomain } from '@/data/questionnaire-tree';

export interface QuestionnaireResult {
  id: string;
  nom: string;
  prix_min: number | null;
  prix_max: number | null;
}

export interface QuestionnaireVariant {
  id: string;
  nom: string;
  description: string | null;
  prix_min: number | null;
  prix_max: number | null;
  display_order: number;
}

export interface IQuestionnaireService {
  getQuestionnaireTree(): Promise<Record<string, QuestionnaireDomain>>;
  clearCache(): void;
}
