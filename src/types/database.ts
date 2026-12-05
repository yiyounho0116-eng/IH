
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "answers": {
                  Row: {
                    "audio_path": string | null,"created_at": string,"duration_sec": number | null,"error_message": string | null,"id": string,"mime_type": string | null,"mock_test_id": string | null,"mode": string,"question_id": string,"question_index": number | null,"question_text": string,"question_type": string,"retry_of": string | null,"size_bytes": number | null,"speech_metrics": Json | null,"status": string,"transcript": string | null,"transcript_edited": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audio_path"?: string | null,"created_at"?: string,"duration_sec"?: number | null,"error_message"?: string | null,"id": string,"mime_type"?: string | null,"mock_test_id"?: string | null,"mode"?: string,"question_id": string,"question_index"?: number | null,"question_text": string,"question_type": string,"retry_of"?: string | null,"size_bytes"?: number | null,"speech_metrics"?: Json | null,"status"?: string,"transcript"?: string | null,"transcript_edited"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "audio_path"?: string | null,"created_at"?: string,"duration_sec"?: number | null,"error_message"?: string | null,"id"?: string,"mime_type"?: string | null,"mock_test_id"?: string | null,"mode"?: string,"question_id"?: string,"question_index"?: number | null,"question_text"?: string,"question_type"?: string,"retry_of"?: string | null,"size_bytes"?: number | null,"speech_metrics"?: Json | null,"status"?: string,"transcript"?: string | null,"transcript_edited"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "answers_mock_test_id_fkey"
      columns: ["mock_test_id"]
isOneToOne: false
      referencedRelation: "mock_tests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answers_retry_of_fkey"
      columns: ["retry_of"]
isOneToOne: false
      referencedRelation: "answers"
      referencedColumns: ["id"]
    }
                  ]
                },"evaluations": {
                  Row: {
                    "answer_id": string,"coherence": number,"confidence": string,"content_development": number,"created_at": string,"fluency": number,"grammar": number,"id": string,"model": string,"question_type": string,"result": NonNullable<Json>,"schema_version": number,"total_score": number,"user_id": string,"vocabulary": number,"weakness_tags": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "answer_id": string,"coherence": number,"confidence": string,"content_development": number,"created_at"?: string,"fluency": number,"grammar": number,"id"?: string,"model": string,"question_type": string,"result": NonNullable<Json>,"schema_version": number,"total_score": number,"user_id": string,"vocabulary": number,"weakness_tags"?: (string)[]
                  }
                  Update: {
                    "answer_id"?: string,"coherence"?: number,"confidence"?: string,"content_development"?: number,"created_at"?: string,"fluency"?: number,"grammar"?: number,"id"?: string,"model"?: string,"question_type"?: string,"result"?: NonNullable<Json>,"schema_version"?: number,"total_score"?: number,"user_id"?: string,"vocabulary"?: number,"weakness_tags"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "evaluations_answer_id_fkey"
      columns: ["answer_id"]
isOneToOne: true
      referencedRelation: "answers"
      referencedColumns: ["id"]
    }
                  ]
                },"learning_items": {
                  Row: {
                    "completed": boolean,"created_at": string,"data": Json | null,"id": string,"item_id": string,"kind": string,"last_step": number,"memorized": boolean,"needs_review": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed"?: boolean,"created_at"?: string,"data"?: Json | null,"id"?: string,"item_id": string,"kind": string,"last_step"?: number,"memorized"?: boolean,"needs_review"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "completed"?: boolean,"created_at"?: string,"data"?: Json | null,"id"?: string,"item_id"?: string,"kind"?: string,"last_step"?: number,"memorized"?: boolean,"needs_review"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"mock_tests": {
                  Row: {
                    "completed_at": string | null,"difficulty": number,"error_message": string | null,"id": string,"questions": NonNullable<Json>,"report": Json | null,"started_at": string,"status": string,"submitted_at": string | null,"survey_topics": (string)[],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"difficulty": number,"error_message"?: string | null,"id"?: string,"questions": NonNullable<Json>,"report"?: Json | null,"started_at"?: string,"status"?: string,"submitted_at"?: string | null,"survey_topics"?: (string)[],"user_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"difficulty"?: number,"error_message"?: string | null,"id"?: string,"questions"?: NonNullable<Json>,"report"?: Json | null,"started_at"?: string,"status"?: string,"submitted_at"?: string | null,"survey_topics"?: (string)[],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"daily_goal_minutes": number,"exam_date": string | null,"id": string,"self_assessment_level": number,"survey_topics": (string)[],"target_grade": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"daily_goal_minutes"?: number,"exam_date"?: string | null,"id": string,"self_assessment_level"?: number,"survey_topics"?: (string)[],"target_grade"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"daily_goal_minutes"?: number,"exam_date"?: string | null,"id"?: string,"self_assessment_level"?: number,"survey_topics"?: (string)[],"target_grade"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
