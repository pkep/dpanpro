import { supabase } from '@/integrations/supabase/client';
import type { IQuestionnaireService, QuestionnaireResult, QuestionnaireVariant } from '@/services/interfaces/questionnaire.interface';

class SupabaseQuestionnaireService implements IQuestionnaireService {
  async getQuestionnaireTree(): Promise<Record<string, any>> {
    // Implementation would be similar to existing service
    return {};
  }

  clearCache(): void {
    // This service does not cache questionnaire data.
  }

  async getQuestionnaireResult(resultId: string): Promise<QuestionnaireResult | null> {
    try {
      const { data, error } = await supabase
        .from('questionnaire_resultats')
        .select('id, nom, prix_min, prix_max')
        .eq('id', resultId)
        .single();

      if (error) {
        console.error('Error fetching questionnaire result:', error);
        return null;
      }

      return data as QuestionnaireResult;
    } catch (err) {
      console.error('Error in getQuestionnaireResult:', err);
      return null;
    }
  }

  async getQuestionnaireVariants(resultId: string): Promise<QuestionnaireVariant[]> {
    try {
      const { data, error } = await supabase
        .from('questionnaire_variantes')
        .select('id, nom, description, prix_min, prix_max, display_order')
        .eq('resultat_id', resultId)
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) {
        console.error('Error fetching questionnaire variants:', error);
        return [];
      }

      return (data || []) as QuestionnaireVariant[];
    } catch (err) {
      console.error('Error in getQuestionnaireVariants:', err);
      return [];
    }
  }
}

export const supabaseQuestionnaireService = new SupabaseQuestionnaireService();

