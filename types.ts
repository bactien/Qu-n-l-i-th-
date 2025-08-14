
export enum UserPlan {
  Free = 'Free',
  Pro = 'Pro',
}

export enum NavigationTab {
  Dashboard = 'Tổng quan',
  Projects = 'Công trình', // NEW
  ProjectMap = 'Bản đồ công trình', // NEW
  Notifications = 'Thông báo',
  Workers = 'Đội thợ',
  Jobs = 'Lịch công việc',
  Financials = 'Tài chính',
  Quotes = 'Báo giá',
  Chat = 'Liên lạc',
  Reports = 'Báo cáo & Phân tích',
  JourneyPlanner = 'Hoạch định lộ trình',
  AiAssistant = 'Trợ lý ảo AI',
  Gallery = 'Thư viện ảnh',
  Reviews = 'Đánh giá',
  Clients = 'Khách hàng',
  Settings = 'Cài đặt',
}

export enum UserRole {
  Admin = 'Quản trị viên',
  ProjectManager = 'Quản lý dự án',
  Accountant = 'Kế toán',
}

export interface InternalUser {
  id: number;
  email: string;
  role: UserRole;
}

export interface CompanyProfile {
  name: string;
  address: string;
  taxCode: string;
  bankInfo: string;
  logo: string; // base64 encoded image
}


export interface Client {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string;
}

export interface Worker {
  id: number;
  name: string;
  phone: string;
  area: string;
  experience: number; // in years
  hasTools: boolean;
  teamSize: number;
  notes: string;
  inviteEmail?: string;
  invited?: boolean;
}

export enum JobStatus {
  NotAssigned = 'Chưa giao',
  InProgress = 'Đang làm',
  Completed = 'Hoàn thành',
  Delayed = 'Trễ hạn',
}

export interface ChecklistItem {
  id: number;
  text: string;
  completed: boolean;
}

export interface JobComment {
  id: number;
  author: string; 
  role: 'manager' | 'worker';
  text: string;
  timestamp: string;
}

// --- NEW PROJECT TYPES ---
export enum ProjectStatus {
  Planning = 'Lên kế hoạch',
  InProgress = 'Đang thi công',
  Completed = 'Hoàn thành',
  OnHold = 'Tạm dừng',
}

export interface Project {
  id: number;
  name: string;
  address: string;
  clientId: number;
  status: ProjectStatus;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  budget: number;
  latitude: number;
  longitude: number;
}


export interface Job {
  id: number;
  projectId: number; // REPLACES project: string
  teamName: string;
  task: string;
  deadline: string; // YYYY-MM-DD
  assignedAt: string; // YYYY-MM-DD HH:mm
  status: JobStatus;
  notes: string;
  checklist?: ChecklistItem[];
  comments?: JobComment[];
  costEstimate?: CostEstimate;
  quoteId?: number;
}

export enum PaymentStatus {
  Pending = 'Chờ thanh toán',
  Partial = 'Đã tạm ứng',
  Paid = 'Đã thanh toán',
  Overdue = 'Quá hạn',
}

export interface Payment {
  id: number;
  projectId: number; // REPLACES project: string
  teamName: string;
  contractAmount: number;
  advance: number;
  finalPayment: number;
  status: PaymentStatus;
}

export interface QuoteItem {
    id: number;
    item: string;
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
}

export interface Quote {
    id: number;
    jobId: number;
    projectId: number; // NEW
    clientId: number;
    quoteNumber: string;
    issueDate: string; // YYYY-MM-DD
    expiryDate: string; // YYYY-MM-DD
    items: QuoteItem[];
    subtotal: number;
    tax: number; // can be 0
    total: number;
    terms: string;
    status: 'draft' | 'sent' | 'accepted' | 'rejected';
}


export interface Photo {
  id: number;
  projectId: number; // REPLACES project: string
  date: string; // YYYY-MM-DD
  url: string;
  description: string;
}

export interface Evaluation {
  id: number;
  teamName: string;
  projectId: number; // REPLACES project: string
  attitude: number; // 1-5
  progress: number; // 1-5
  skill: number; // 1-5
  communication: number; // 1-5
  notes: string;
}

export interface Message {
  id: number;
  teamName: string;
  text: string;
  sender: 'manager' | 'team';
  timestamp: string;
}

export type NotificationType = 'info' | 'alert' | 'success';

export interface NotificationLink {
  tab: NavigationTab;
  itemId?: number;
  projectId?: number; // Replaces projectName
}

export interface Notification {
  id: number;
  text: string;
  type: NotificationType;
  isRead: boolean;
  timestamp: string; // ISO string
  link?: NotificationLink;
}

export interface CostItem {
    item: string;
    quantity: string;
    unitPrice: number;
    total: number;
}

export interface CostEstimate {
    materials: CostItem[];
    labor: {
        description: string;
        hours: number;
        rate: number;
        total: number;
    };
    totalEstimate: number;
    notes: string;
}

export enum SearchResultType {
    Worker = 'Đội thợ',
    Job = 'Công việc',
    Payment = 'Thanh toán',
    Project = 'Công trình'
}

export interface SearchResult {
    id: number | string;
    type: SearchResultType;
    title: string;
    subtitle: string;
    link: NotificationLink;
}

export interface AiChatMessage {
    id: number;
    text: string;
    sender: 'user' | 'ai' | 'loading';
}

export interface AiInsight {
  id: number;
  type: 'risk' | 'opportunity' | 'optimization';
  text: string;
  link?: NotificationLink;
}

export interface JourneyLocation {
  type: 'start' | 'end' | 'gas' | 'shop' | 'food';
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface JourneyPlan {
  textPlan: string;
  locations: JourneyLocation[];
}

export type ViewingRole = { type: 'manager', role: UserRole } | { type: 'worker', id: number } | { type: 'client', id: number };

export type NavItemType = {
    type: 'item';
    tab: NavigationTab;
    icon: string | string[];
}

export type NavGroup = {
    type: 'group';
    name: string;
    icon: string | string[];
    tabs: NavItemType[];
}
