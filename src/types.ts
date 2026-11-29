export type UserRole = 'admin' | 'professor' | 'aluno';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface DisciplineSummary {
  id: number;
  course_id: number;
  cohort_id: number;
  professor_id: number;
  professor_name?: string;
  title: string;
  workload_hours: number;
  syllabus: string;
}

export interface CohortItem {
  id: number;
  course_id: number;
  name: string;
  start_date: string;
  end_date: string;
  status: 'aberta' | 'em_andamento' | 'encerrada';
  course_title?: string;
  area?: 'Teológica' | 'Jurídica';
  student_count?: number;
  disciplines?: DisciplineSummary[];
}

export interface CourseModulePreview {
  id: number;
  title: string;
  discipline_title: string;
  lesson_count: number;
  workload_hours?: number;
  summary?: string;
  order_index?: number;
}

export interface CourseItem {
  id: number;
  title: string;
  area: 'Teológica' | 'Jurídica';
  modality: 'Curso Livre';
  workload_hours: number;
  syllabus: string;
  total_price_cents: number;
  installment_count: number;
  allows_single_payment: number;
  allows_recurring: number;
  cover_image: string;
  cohorts?: CohortItem[];
  modules?: CourseModulePreview[];
}

export interface FaturaItem {
  id: number;
  enrollment_id: number;
  student_id: number;
  course_id: number;
  student_name?: string;
  student_email?: string;
  student_cpf?: string;
  course_title?: string;
  area?: string;
  description: string;
  installment_number: number;
  total_installments: number;
  amount_cents: number;
  due_date: string;
  paid_at: string | null;
  billing_type: 'PIX' | 'BOLETO' | 'DEBIT_CARD' | 'CREDIT_CARD';
  payment_mode: 'unico' | 'recorrente';
  card_installments?: number;
  card_last4?: string | null;
  card_brand?: string | null;
  card_holder_name?: string | null;
  status: 'PENDING' | 'RECEIVED' | 'CONFIRMED' | 'OVERDUE' | 'REFUNDED';
  asaas_customer_id: string | null;
  asaas_payment_id: string | null;
  asaas_subscription_id: string | null;
  asaas_invoice_url: string | null;
  pix_qr_code_base64: string | null;
  pix_copy_paste: string | null;
  boleto_digitable_line: string | null;
  last_webhook_event: string | null;
  last_webhook_at: string | null;
}

export interface IssuedDocumentItem {
  id: number;
  student_id: number;
  cohort_id: number;
  student_name?: string;
  cohort_name?: string;
  doc_type: 'declaracao_matricula' | 'historico_escolar' | 'certificado_conclusao';
  verification_hash: string;
  snapshot_json: string;
  snapshot?: any;
  issued_by: string;
  approved: number;
  issued_at: string;
}
