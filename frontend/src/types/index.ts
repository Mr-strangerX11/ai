export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface Customer {
  id: number
  name: string
  email: string
  phone?: string
  company?: string
  status: 'lead' | 'active' | 'inactive'
  pipeline_stage: 'prospect' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
  total_value: number
  notes?: string
  created_at: string
}

export interface Transaction {
  id: number
  type: 'income' | 'expense'
  amount: number
  category: string
  description: string
  date: string
}

export interface Invoice {
  id: number
  invoice_number: string
  client_name: string
  client_email?: string
  amount: number
  tax: number
  total: number
  description?: string
  status: 'unpaid' | 'paid'
  created_at: string
  paid_at?: string
}

export interface Task {
  id: number
  title: string
  description?: string
  status: 'pending' | 'in_progress' | 'done'
  due_at?: string
  created_at: string
}

export interface Memory {
  id: number
  category: string
  key: string
  value: string
}

export interface AgentStatus {
  name: string
  role: string
  emoji: string
  status: 'idle' | 'thinking' | 'done' | 'error'
  output?: string
}

export interface AgentTask {
  task_id: string
  command: string
  status: 'running' | 'completed' | 'failed'
  agents: AgentStatus[]
  log: string[]
  result?: string
  created_at: string
}

export interface DashboardStats {
  total_revenue: number
  total_customers: number
  pending_tasks: number
  unpaid_invoices: number
  monthly_revenue: { month: string; amount: number }[]
  recent_activity: { text: string; time: string; type: string }[]
}
