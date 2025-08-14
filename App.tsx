
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import ReactDOMServer from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { UserPlan, NavigationTab, Worker, Job, JobStatus, Payment, PaymentStatus, Evaluation, Photo, Message, Notification, NotificationType, NotificationLink, CostEstimate, SearchResult, SearchResultType, AiChatMessage, JourneyPlan, JourneyLocation, Client, CompanyProfile, ViewingRole, ChecklistItem, JobComment, UserRole, InternalUser, NavGroup, NavItemType, CostItem, Quote, QuoteItem, AiInsight, Project, ProjectStatus } from './types';
import { analyzeTeamPerformance, generatePhotoRequestMessage, analyzeImageQuality, planJourney, suggestTeamForJob, summarizeReports, estimateJobCost, getAiChatResponse, getDashboardInsights, performAiSearch, generateStatusUpdateMessage } from './services/geminiService';

// --- Leaflet Type Definitions for TypeScript ---
declare namespace L {
  class Layer {
    addTo(map: Map | FeatureGroup<any>): this;
  }
  class Icon extends Layer {}
  class DivIcon extends Icon {}
  class Marker extends Layer {
    bindPopup(content: string | HTMLElement): this;
    openPopup(): this;
    on(type: string, fn: (event: any) => void): this;
  }
  interface LatLngBounds {
    pad(bufferRatio: number): LatLngBounds;
    isValid(): boolean;
  }
  interface FeatureGroup<T extends Layer = any> extends Layer {
    addTo(map: Map): this;
    getBounds(): LatLngBounds;
    clearLayers(): this;
    addLayer(layer: Layer): this;
  }
  interface Map extends Layer {
    setView(center: LatLngExpression, zoom: number): this;
    eachLayer(fn: (layer: Layer) => void): this;
    removeLayer(layer: Layer): this;
    fitBounds(bounds: LatLngBoundsExpression, options?: object): this;
    getBounds(): LatLngBounds;
    remove(): this;
  }
  type LatLngExpression = [number, number] | { lat: number; lng: number };
  type LatLngBoundsExpression = LatLngBounds | [LatLngExpression, LatLngExpression];
  function map(element: string | HTMLElement, options?: object): Map;
  function tileLayer(urlTemplate: string, options?: object): Layer;
  function marker(latlng: LatLngExpression, options?: { icon?: Icon }): Marker;
  function featureGroup(layers?: Layer[]): FeatureGroup;
  function divIcon(options: object): DivIcon;
}

declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
        jspdf: any;
        html2canvas: any;
    }
}

// --- MOCK DATA ---
const initialClients: Client[] = [
  { id: 1, name: 'Nguyễn Văn An', company: 'Công ty TNHH An Phát', email: 'an.nguyen@anphat.com', phone: '0912345678' },
  { id: 2, name: 'Trần Thị Bình', company: 'Tập đoàn Bình Minh', email: 'binh.tran@binhminhcorp.vn', phone: '0987654321' },
  { id: 3, name: 'Lê Minh Cường', company: 'Cá nhân', email: 'cuong.le@gmail.com', phone: '0903334444' },
];

const initialProjects: Project[] = [
    { id: 1, name: 'Biệt thự Sala', address: '123 Mai Chí Thọ, TP. Thủ Đức, TP.HCM', clientId: 1, status: ProjectStatus.InProgress, startDate: '2024-07-20', endDate: '2024-08-30', budget: 500000000, latitude: 10.7788, longitude: 106.7493 },
    { id: 2, name: 'Chung cư The View', address: '456 Nguyễn Hữu Thọ, Quận 7, TP.HCM', clientId: 2, status: ProjectStatus.InProgress, startDate: '2024-07-22', endDate: '2024-09-15', budget: 120000000, latitude: 10.7303, longitude: 106.7027 },
    { id: 3, name: 'Nhà phố Gò Vấp', address: '789 Quang Trung, Gò Vấp, TP.HCM', clientId: 3, status: ProjectStatus.Completed, startDate: '2024-07-10', endDate: '2024-07-30', budget: 85000000, latitude: 10.8359, longitude: 106.6663 },
    { id: 4, name: 'Văn phòng ABC', address: '101 Lê Lợi, Quận 1, TP.HCM', clientId: 1, status: ProjectStatus.OnHold, startDate: '2024-07-15', endDate: '2024-08-20', budget: 150000000, latitude: 10.7756, longitude: 106.7001 },
    { id: 5, name: 'Tòa nhà Bitexco', address: '2 Hải Triều, Bến Nghé, Quận 1, TP.HCM', clientId: 2, status: ProjectStatus.Planning, startDate: '2024-09-01', endDate: '2024-11-01', budget: 1200000000, latitude: 10.7716, longitude: 106.7045 },
];

const initialWorkers: Worker[] = [
  { id: 1, name: 'Đội A - Anh Tuấn', phone: '0901234567', area: 'Quận 1, Quận 3, Bình Thạnh', experience: 10, hasTools: true, teamSize: 5, notes: 'Chuyên biệt thự, dự án lớn. Rất có kinh nghiệm.', inviteEmail: 'tuan@example.com', invited: true },
  { id: 2, name: 'Đội B - Anh Hùng', phone: '0908765432', area: 'Quận 7, Nhà Bè', experience: 8, hasTools: true, teamSize: 4, notes: 'Tay nghề tốt, làm việc nhanh gọn.', inviteEmail: 'hung@example.com', invited: true },
  { id: 3, name: 'Đội C - Chú Ba', phone: '0913112233', area: 'Gò Vấp, Quận 12', experience: 15, hasTools: true, teamSize: 6, notes: 'Lão làng trong nghề, chuyên trị ca khó.', inviteEmail: 'chuba@example.com', invited: false },
  { id: 4, name: 'Đội D - Anh Minh', phone: '0988998877', area: 'TP. Thủ Đức', experience: 5, hasTools: true, teamSize: 3, notes: 'Nhiệt tình, làm việc cẩn thận.', inviteEmail: 'minh@example.com', invited: false },
  { id: 5, name: 'Đội E - Anh Sáu', phone: '0939456789', area: 'Tân Bình, Tân Phú', experience: 12, hasTools: false, teamSize: 4, notes: 'Cần trang bị thêm đồ nghề.', inviteEmail: 'sau@example.com', invited: false },
  { id: 6, name: 'Đội F - Anh Tâm', phone: '0918123456', area: 'Quận 10, Quận 5', experience: 7, hasTools: true, teamSize: 4, notes: 'Chuyên cửa hàng, showroom.', inviteEmail: 'tam@example.com', invited: true },
  { id: 7, name: 'Đội G - Chú Tư', phone: '0909090909', area: 'Bình Chánh, Hóc Môn', experience: 20, hasTools: true, teamSize: 8, notes: 'Đội lớn, nhận công trình nhà xưởng.', inviteEmail: 'tu@example.com', invited: false },
];

const initialJobs: Job[] = [
  { id: 1, projectId: 1, teamName: 'Đội A - Anh Tuấn', task: 'Lắp đặt hệ cửa nhôm Xingfa và vách kính', deadline: '2024-08-15', assignedAt: '2024-07-20 09:00', status: JobStatus.InProgress, notes: 'Yêu cầu thẩm mỹ cao.', checklist: [ {id: 1, text: 'Lắp khung bao', completed: true}, {id: 2, text: 'Lắp cánh cửa', completed: false}, {id: 3, text: 'Bơm keo silicone', completed: false}, {id: 4, text: 'Lắp kính', completed: false} ], comments: [{id: 1, author: 'Quản lý', role: 'manager', text: 'Nhớ kiểm tra kỹ ron cao su nhé.', timestamp: '2024-07-21T10:00:00Z'}] },
  { id: 2, projectId: 2, teamName: 'Đội B - Anh Hùng', task: 'Thi công lan can kính cường lực', deadline: '2024-08-10', assignedAt: '2024-07-22 14:00', status: JobStatus.InProgress, notes: 'Chú ý an toàn lao động trên cao.', checklist: [{id:1, text: 'Lắp trụ', completed: true}, {id:2, text: 'Lắp kính', completed: true}, {id:3, text: 'Lắp tay vịn', completed: false}], comments: [] },
  { id: 3, projectId: 3, teamName: 'Đội C - Chú Ba', task: 'Sửa chữa, thay mới cửa sổ', deadline: '2024-07-30', assignedAt: '2024-07-25 08:00', status: JobStatus.Completed, notes: 'Đã nghiệm thu, khách hàng hài lòng.', quoteId: 1, checklist: [], comments: [] },
  { id: 4, projectId: 4, teamName: 'Đội A - Anh Tuấn', task: 'Lắp vách ngăn nhôm kính văn phòng', deadline: '2024-07-28', assignedAt: '2024-07-15 11:00', status: JobStatus.Delayed, notes: 'Trễ do vướng khâu mặt bằng.', checklist: [], comments: [] },
  { id: 5, projectId: 5, teamName: '', task: 'Bảo trì hệ thống kính mặt dựng', deadline: '2024-09-01', assignedAt: '', status: JobStatus.NotAssigned, notes: 'Cần đội có kinh nghiệm làm tòa nhà cao tầng.', checklist: [], comments: [] },
];

const initialPayments: Payment[] = [
  { id: 1, projectId: 1, teamName: 'Đội A - Anh Tuấn', contractAmount: 250000000, advance: 100000000, finalPayment: 0, status: PaymentStatus.Partial },
  { id: 2, projectId: 2, teamName: 'Đội B - Anh Hùng', contractAmount: 120000000, advance: 50000000, finalPayment: 0, status: PaymentStatus.Partial },
  { id: 3, projectId: 3, teamName: 'Đội C - Chú Ba', contractAmount: 85000000, advance: 30000000, finalPayment: 55000000, status: PaymentStatus.Paid },
  { id: 4, projectId: 4, teamName: 'Đội A - Anh Tuấn', contractAmount: 150000000, advance: 50000000, finalPayment: 0, status: PaymentStatus.Overdue },
];

const initialPhotos: Photo[] = [
    { id: 1, projectId: 1, date: '2024-07-22', url: 'https://i.imgur.com/gTQUv2j.jpeg', description: 'Lắp đặt khung bao tầng trệt' },
    { id: 2, projectId: 2, date: '2024-07-23', url: 'https://i.imgur.com/mZk8Z1D.jpeg', description: 'Lắp lan can tầng 10' },
    { id: 3, projectId: 1, date: '2024-07-24', url: 'https://i.imgur.com/BfA2aC3.jpeg', description: 'Hoàn thiện cửa sổ phòng ngủ master' },
    { id: 4, projectId: 3, date: '2024-07-26', url: 'https://i.imgur.com/m3vRAjU.jpeg', description: 'Nghiệm thu cuối cùng' },
];

const initialEvaluations: Evaluation[] = [
  { id: 1, teamName: 'Đội A - Anh Tuấn', projectId: 1, attitude: 5, progress: 4, skill: 5, communication: 5, notes: 'Rất chuyên nghiệp, chủ động.' },
  { id: 2, teamName: 'Đội B - Anh Hùng', projectId: 2, attitude: 4, progress: 5, skill: 4, communication: 4, notes: 'Làm việc nhanh, đúng tiến độ.' },
  { id: 3, teamName: 'Đội C - Chú Ba', projectId: 3, attitude: 5, progress: 5, skill: 5, communication: 4, notes: 'Kinh nghiệm dày dặn, xử lý tốt.' },
  { id: 4, teamName: 'Đội A - Anh Tuấn', projectId: 4, attitude: 4, progress: 3, skill: 5, communication: 4, notes: 'Gặp khó khăn khách quan nhưng vẫn cố gắng.' },
];

const initialInternalUsers: InternalUser[] = [
    { id: 1, email: 'admin@amador.com', role: UserRole.Admin },
    { id: 2, email: 'manager@amador.com', role: UserRole.ProjectManager },
    { id: 3, email: 'accountant@amador.com', role: UserRole.Accountant },
];

const initialCompanyProfile: CompanyProfile = {
  name: 'Công ty TNHH Nhôm Kính Amador',
  address: '123 Đường ABC, Phường X, Quận Y, TP. HCM',
  taxCode: '0123456789',
  bankInfo: 'Ngân hàng ACB - PGD Z - STK: 987654321',
  logo: '', // initially no logo
};

const initialQuotes: Quote[] = [
    {
        id: 1,
        jobId: 3,
        projectId: 3,
        clientId: 3,
        quoteNumber: 'BG-2024-001',
        issueDate: '2024-07-24',
        expiryDate: '2024-08-24',
        items: [
            { id: 1, item: 'Cửa sổ nhôm Xingfa', description: 'Hệ 55, màu ghi', quantity: 5, unitPrice: 3500000, total: 17500000 },
            { id: 2, item: 'Phụ kiện Kinlong', description: 'Đồng bộ cho 5 cửa sổ', quantity: 5, unitPrice: 800000, total: 4000000 }
        ],
        subtotal: 21500000,
        tax: 2150000,
        total: 23650000,
        terms: 'Thanh toán 50% khi ký hợp đồng, 50% còn lại khi nghiệm thu.',
        status: 'accepted',
    }
];

const initialMessages: Message[] = [
    { id: 1, teamName: 'Đội A - Anh Tuấn', text: 'Bên anh đã nhận đủ vật tư cho dự án Sala chưa?', sender: 'manager', timestamp: '2024-07-20T09:05:00Z' },
    { id: 2, teamName: 'Đội A - Anh Tuấn', text: 'Dạ nhận đủ rồi sếp. Mai tụi em bắt đầu triển khai.', sender: 'team', timestamp: '2024-07-20T09:10:00Z' },
    { id: 3, teamName: 'Đội B - Anh Hùng', text: 'Nhờ sếp duyệt tạm ứng cho công trình The View nhé.', sender: 'team', timestamp: '2024-07-21T11:20:00Z' },
    { id: 4, teamName: 'Đội B - Anh Hùng', text: 'Ok anh, tôi đã gửi yêu cầu cho kế toán.', sender: 'manager', timestamp: '2024-07-21T11:25:00Z' },
];

const initialNotifications: Notification[] = [
    { id: 1, text: "Báo giá cho công trình Nhà phố Gò Vấp đã được khách hàng chấp nhận.", type: 'success', isRead: false, timestamp: new Date().toISOString(), link: { tab: NavigationTab.Quotes, itemId: 1, projectId: 3 } },
    { id: 2, text: "Thanh toán cho công trình Văn phòng ABC đã quá hạn.", type: 'alert', isRead: false, timestamp: new Date(Date.now() - 86400000).toISOString(), link: { tab: NavigationTab.Financials, itemId: 4, projectId: 4 } },
    { id: 3, text: "Đội A - Anh Tuấn đã tải lên ảnh mới cho công trình Biệt thự Sala.", type: 'info', isRead: true, timestamp: new Date(Date.now() - 2 * 86400000).toISOString(), link: { tab: NavigationTab.Gallery, projectId: 1 } },
];


// --- SVG Icons ---
const Icon = ({ path, className = 'w-6 h-6' }: { path: string | string[], className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none" strokeWidth="2">
        {Array.isArray(path) ? path.map((p, i) => <path key={i} d={p} />) : <path d={path} />}
    </svg>
);
const SpinnerIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
    <svg className={`animate-spin ${className}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const icons = {
  [NavigationTab.AiAssistant]: "M9.813 11.925c.39.39 1.024.39 1.414 0l3.863-3.862a1.024 1.024 0 10-1.448-1.448L11.25 8.987l-2.363-2.362a1.024 1.024 0 10-1.448 1.448l2.374 2.374zm-2.25 2.25a.75.75 0 01.75-.75h4.5a.75.75 0 010 1.5h-4.5a.75.75 0 01-.75-.75zm.75 2.25a.75.75 0 000 1.5h2.25a.75.75 0 000-1.5H8.313zM4.04 4.04a.75.75 0 011.06 0l1.25 1.25a.75.75 0 01-1.06 1.06l-1.25-1.25a.75.75 0 010-1.06zM16.96 4.04a.75.75 0 011.06 0l1.25 1.25a.75.75 0 11-1.06 1.06l-1.25-1.25a.75.75 0 010-1.06zM18.25 11.25a.75.75 0 00-1.5 0v2.25a.75.75 0 001.5 0v-2.25zM4.04 16.96a.75.75 0 011.06 0l1.25 1.25a.75.75 0 11-1.06 1.06l-1.25-1.25a.75.75 0 010-1.06zM16.96 16.96a.75.75 0 011.06 0l1.25 1.25a.75.75 0 11-1.06 1.06l-1.25-1.25a.75.75 0 010-1.06zM7.25 11.25a.75.75 0 00-1.5 0v2.25a.75.75 0 001.5 0v-2.25zM12 2.25a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0112 2.25zM12 18.25a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5a.75.75 0 01.75-.75z",
  [NavigationTab.Chat]: "M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z",
  [NavigationTab.Clients]: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.53-2.499M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-4.663M12 3.375c-1.621 0-3.074.49-4.398 1.362A12.025 12.025 0 0012 15a12.025 12.025 0 004.398-10.263A9.354 9.354 0 0012 3.375z",
  [NavigationTab.Dashboard]: "M19.5 12c0-1.232.046-2.453.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3m-12 3c0 1.232-.046 2.453-.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3l-3 3",
  [NavigationTab.Financials]: "M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.75A.75.75 0 013 4.5h.75m0 0a.75.75 0 01.75.75v.75h.75a.75.75 0 010 1.5h-.75v.75a.75.75 0 01-.75.75h-.75a.75.75 0 01-.75-.75v-.75A.75.75 0 012.25 9h.75A.75.75 0 013.75 8.25v-.75a3 3 0 013-3h1.5a.75.75 0 01.75.75v.75m0 0v.375c0 .621.504 1.125 1.125 1.125h1.5a1.125 1.125 0 011.125-1.125v-.375m0 0a3 3 0 013 3V15m-6 0v-1.5a1.5 1.5 0 013 0v1.5m0 0a1.5 1.5 0 01-1.5 1.5h-1.5a1.5 1.5 0 01-1.5-1.5m0 0h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  [NavigationTab.Gallery]: "M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm16.5-19.5h-16.5a3 3 0 00-3 3v12a3 3 0 003 3h16.5a3 3 0 003-3V6a3 3 0 00-3-3z",
  [NavigationTab.Jobs]: "M8.25 6.75h7.5v7.5h-7.5v-7.5zM12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 9a.75.75 0 00-1.5 0v2.25H9a.75.75 0 000 1.5h2.25V15a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25V9z",
  [NavigationTab.JourneyPlanner]: "M9 6.75V15m6-6v8.25m.5-10.5h-13a.5.5 0 00-.5.5v13c0 .276.224.5.5.5h13a.5.5 0 00.5-.5v-13a.5.5 0 00-.5-.5z",
  [NavigationTab.Notifications]: "M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0",
  [NavigationTab.Projects]: "M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z",
  [NavigationTab.ProjectMap]: "M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m10.5-3.75a.75.75 0 00-1.5 0v3.75a.75.75 0 001.5 0V3.75zM8.25 7.5v3.75a.75.75 0 01-1.5 0V7.5a.75.75 0 011.5 0zM15 7.5v3.75a.75.75 0 01-1.5 0V7.5a.75.75 0 011.5 0z",
  [NavigationTab.Quotes]: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z",
  [NavigationTab.Reports]: "M3 13.5h.75v6.75H3v-6.75zM8.25 7.5h.75v12.75H8.25V7.5zM13.5 10.5h.75v9.75h-.75V10.5zM18.75 4.5h.75v15.75h-.75V4.5z",
  [NavigationTab.Reviews]: "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.324l5.58.513a.563.563 0 01.31.95l-4.232 3.583a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.232-3.582a.562.562 0 01.31-.95l5.58-.513a.563.563 0 00.475-.324L11.48 3.5z",
  [NavigationTab.Settings]: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.438.995s.145.755.438.995l1.003.827c.48.398.665 1.043.42 1.597l-1.296 2.247a1.125 1.125 0 01-1.37.49l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.333.183-.582.495-.645.87l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.063-.374-.313-.686-.645-.87a6.52 6.52 0 01-.22-.127c-.324-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.37-.49l-1.296-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.437-.995s-.145-.755-.437-.995l-1.004-.827a1.125 1.125 0 01-.42-1.597l1.296-2.247a1.125 1.125 0 011.37-.49l1.217.456c.355.133.75.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.645-.87l.213-1.281zM12 15a3 3 0 100-6 3 3 0 000 6z",
  [NavigationTab.Workers]: "M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m-7.5-2.952A9.094 9.094 0 0012 15.75c-2.036 0-3.86-1.02-4.95-2.62m0 0A9.11 9.11 0 0112 12c2.036 0 3.86 1.02 4.95 2.62m0 0A9.094 9.094 0 0018 15.75c2.036 0 3.86-1.02 4.95-2.62m0 0A9.11 9.11 0 0112 12c-2.036 0-3.86-1.02-4.95-2.62M12 12a3 3 0 110-6 3 3 0 010 6z",
};

const App: React.FC = () => {
  // --- STATE MANAGEMENT ---
  const [userPlan, setUserPlan] = useState<UserPlan>(UserPlan.Pro);
  const [currentUser, setCurrentUser] = useState<InternalUser>(initialInternalUsers[0]);
  const [viewingRole, setViewingRole] = useState<ViewingRole>({ type: 'manager', role: UserRole.Admin });
  const [activeTab, setActiveTab] = useState<NavigationTab>(NavigationTab.Dashboard);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(window.innerWidth > 768);
  const [toast, setToast] = useState<{ id: number, message: string, type: 'success' | 'error' | 'info' } | null>(null);
  
  // Data states
  const [workers, setWorkers] = useState<Worker[]>(initialWorkers);
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [evaluations, setEvaluations] = useState<Evaluation[]>(initialEvaluations);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [aiInsights, setAiInsights] = useState<AiInsight[]>([]);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [quotes, setQuotes] = useState<Quote[]>(initialQuotes);
  const [internalUsers, setInternalUsers] = useState<InternalUser[]>(initialInternalUsers);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(initialCompanyProfile);
  
  // UI states
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalContent, setModalContent] = useState<React.ReactNode | null>(null);
  const [isLoading, setIsLoading] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);

  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.FeatureGroup | null>(null);

  // --- DERIVED STATE & MEMOIZED VALUES ---
  const unreadNotifsCount = useMemo(() => notifications.filter(n => !n.isRead).length, [notifications]);
  
  const getProjectName = useCallback((projectId: number) => {
    return projects.find(p => p.id === projectId)?.name || 'N/A';
  }, [projects]);
  
  const getClientName = useCallback((clientId: number) => {
    return clients.find(c => c.id === clientId)?.name || 'N/A';
  }, [clients]);

  // --- EFFECTS ---
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => setIsDarkMode(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);
  
  useEffect(() => {
    if (activeTab === NavigationTab.Dashboard && aiInsights.length === 0) {
        setIsLoading(prev => ({ ...prev, insights: true }));
        const context = { workers, jobs, payments, projects };
        getDashboardInsights(context)
            .then(res => {
                try {
                    const data = JSON.parse(res);
                    if (data.insights) {
                        setAiInsights(data.insights);
                    } else {
                        console.error("AI insights format error:", data.error || res);
                    }
                } catch(e) {
                     console.error("Failed to parse AI insights:", e);
                }
            })
            .catch(err => console.error("Failed to get dashboard insights", err))
            .finally(() => setIsLoading(prev => ({ ...prev, insights: false })));
    }
  }, [activeTab, workers, jobs, payments, projects, aiInsights.length]);

  // Toast effect
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ id: Date.now(), message, type });
  };
  
  // --- HANDLERS ---
  const handleTabClick = (tab: NavigationTab, link?: NotificationLink) => {
    setActiveTab(tab);
    if (isSidebarOpen && window.innerWidth < 768) {
        setIsSidebarOpen(false);
    }
    
    // Handle deep linking from notifications or search
    if (link) {
        let itemToSelect: any = null;
        let tabToOpen = link.tab;

        if(link.projectId && !link.itemId) {
            itemToSelect = projects.find(p => p.id === link.projectId);
            if (link.tab === NavigationTab.Gallery) {
                setSelectedItem({ type: 'gallery', project: itemToSelect });
                openModal(<GalleryView project={itemToSelect} />);
                return;
            }
            tabToOpen = NavigationTab.Projects;
        } else if (link.itemId) {
             switch (link.tab) {
                case NavigationTab.Jobs:
                    itemToSelect = jobs.find(j => j.id === link.itemId);
                    break;
                case NavigationTab.Financials:
                    itemToSelect = payments.find(p => p.id === link.itemId);
                    break;
                case NavigationTab.Workers:
                     itemToSelect = workers.find(w => w.id === link.itemId);
                    break;
                case NavigationTab.Quotes:
                    itemToSelect = quotes.find(q => q.id === link.itemId);
                    break;
                case NavigationTab.Projects:
                    itemToSelect = projects.find(p => p.id === link.itemId);
                    break;
            }
        }
       
        if (itemToSelect) {
            handleViewDetails(itemToSelect, tabToOpen);
        }
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setIsLoading(prev => ({ ...prev, search: true }));
    
    const context = { workers, jobs, payments, projects };
    try {
        const res = await performAiSearch(searchTerm, context);
        const data = JSON.parse(res);
        if(data.results && data.results.length > 0) {
            setSearchResults(data.results);
        } else {
             setSearchResults([]);
             showToast("Không tìm thấy kết quả phù hợp.", "info");
        }
    } catch (err) {
        console.error("AI Search failed", err);
        showToast("Tìm kiếm AI thất bại. Vui lòng thử lại.", "error");
    } finally {
        setIsLoading(prev => ({ ...prev, search: false }));
    }
  };

  const handleMarkAsRead = (id: number) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };
  
  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  }

  const handleDismissAllNotifs = () => {
      setNotifications([]);
  }

  const openModal = (content: React.ReactNode) => {
    setModalContent(content);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalContent(null);
    setSelectedItem(null);
  };
  
  const handleViewDetails = (item: any, type: NavigationTab) => {
    let content = null;
    setSelectedItem({ ...item, type });
    
    switch (type) {
        case NavigationTab.Workers:
            content = <WorkerView worker={item} />;
            break;
        case NavigationTab.Jobs:
            content = <JobDetailsView job={item} />;
            break;
        case NavigationTab.Projects:
            content = <ProjectDetailsView project={item} />;
            break;
        case NavigationTab.Financials:
            content = <PaymentDetailsView payment={item} />;
            break;
        case NavigationTab.Quotes:
            content = <QuoteDetailsView quote={item} />;
            break;
        case NavigationTab.Clients:
            content = <ClientDetailsView client={item} />;
            break;
    }
    
    if (content) {
        openModal(content);
    }
  };

  const handleUpdateJobStatus = (jobId: number, status: JobStatus) => {
    setJobs(prevJobs => prevJobs.map(job => job.id === jobId ? { ...job, status } : job));
    showToast(`Cập nhật trạng thái công việc #${jobId} thành công.`, 'success');
  };
  
  const handleUpdateChecklist = (jobId: number, checklistId: number, completed: boolean) => {
     setJobs(prevJobs => prevJobs.map(job => {
        if (job.id === jobId) {
            const updatedChecklist = job.checklist?.map(item => 
                item.id === checklistId ? { ...item, completed } : item
            );
            return { ...job, checklist: updatedChecklist };
        }
        return job;
     }));
  }

    const handleSaveProfile = (updatedProfile: CompanyProfile) => {
        setCompanyProfile(updatedProfile);
        showToast('Thông tin công ty đã được cập nhật.', 'success');
    };

    const handleSaveUser = (user: InternalUser) => {
        setInternalUsers(prev => {
            const userExists = prev.find(u => u.id === user.id);
            if (userExists) {
                return prev.map(u => u.id === user.id ? user : u);
            } else {
                const newUser = { ...user, id: Math.max(...prev.map(u => u.id), 0) + 1 };
                return [...prev, newUser];
            }
        });
        showToast('Thông tin người dùng đã được lưu.', 'success');
        closeModal();
    };

    const handleDeleteUser = (userId: number) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa người dùng này không?')) {
            setInternalUsers(prev => prev.filter(u => u.id !== userId));
            showToast('Người dùng đã được xóa.', 'success');
        }
    };
    
    const UserEditForm = ({ user, onSave, onCancel }: { user: Partial<InternalUser>, onSave: (user: InternalUser) => void, onCancel: () => void }) => {
        const [formData, setFormData] = useState({ email: '', role: UserRole.ProjectManager, ...user });

        const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
            const { name, value } = e.target;
            setFormData(prev => ({ ...prev, [name]: value }));
        };

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if(!formData.email) {
                showToast("Email không được để trống", "error");
                return;
            }
            onSave(formData as InternalUser);
        };

        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} required className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500"/>
                </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Vai trò</label>
                    <select name="role" value={formData.role} onChange={handleChange} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500">
                        {Object.values(UserRole).map(role => <option key={role} value={role}>{role}</option>)}
                    </select>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                    <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-transparent rounded-md hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600">Hủy</button>
                    <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-sky-600 border border-transparent rounded-md shadow-sm hover:bg-sky-700">Lưu</button>
                </div>
            </form>
        );
    };

    const handleOpenUserModal = (user?: InternalUser) => {
        const userToEdit = user || { email: '', role: UserRole.ProjectManager };
        openModal(
            <div>
                <h3 className="text-xl font-bold mb-4">{user ? 'Chỉnh sửa người dùng' : 'Thêm người dùng mới'}</h3>
                <UserEditForm user={userToEdit} onSave={handleSaveUser} onCancel={closeModal} />
            </div>
        );
    };


  // --- RENDER METHODS ---
  const renderToast = () => {
    if (!toast) return null;

    const colors = {
      success: 'bg-green-500',
      error: 'bg-red-500',
      info: 'bg-sky-500',
    };
    
    return (
        <div className={`toast-enter fixed top-20 right-4 z-50 p-4 rounded-lg shadow-lg text-white ${colors[toast.type]} flex items-center space-x-3`}>
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="opacity-80 hover:opacity-100 text-2xl font-bold leading-none">&times;</button>
        </div>
    );
  };

  const Modal = ({ children }: { children: React.ReactNode }) => {
    if (!isModalOpen) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex justify-center items-center p-4 modal-backdrop" onClick={closeModal} aria-modal="true" role="dialog">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto modal-content" onClick={e => e.stopPropagation()}>
           <div className="sticky top-0 bg-white dark:bg-slate-800 p-4 border-b dark:border-slate-700 flex justify-between items-center z-10">
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Chi tiết</h2>
                <button onClick={closeModal} className="text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full p-2">
                     <Icon path="M6 18L18 6M6 6l12 12" className="w-6 h-6" />
                </button>
            </div>
            <div className="p-6">
                {children}
            </div>
        </div>
      </div>
    );
  };
  
  const renderStatusBadge = (status: JobStatus | ProjectStatus) => {
    const statusMap: Record<string, string> = {
      [JobStatus.Completed]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      [ProjectStatus.Completed]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      [ProjectStatus.InProgress]: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
      [JobStatus.InProgress]: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
      [JobStatus.Delayed]: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
      [JobStatus.NotAssigned]: 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300',
      [ProjectStatus.Planning]: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
      [ProjectStatus.OnHold]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    };
    return <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusMap[status]}`}>{status}</span>;
  };

  const renderPaymentStatusBadge = (status: PaymentStatus) => {
    const statusMap = {
        [PaymentStatus.Paid]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        [PaymentStatus.Partial]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        [PaymentStatus.Pending]: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        [PaymentStatus.Overdue]: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    };
    return <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusMap[status]}`}>{status}</span>;
  };

  const renderQuoteStatusBadge = (status: 'draft' | 'sent' | 'accepted' | 'rejected') => {
    const baseClasses = "px-3 py-1 text-xs font-semibold rounded-full";
    const statusMap = {
      draft: { text: 'Nháp', classes: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200' },
      sent: { text: 'Đã gửi', classes: 'bg-blue-200 text-blue-800 dark:bg-blue-800 dark:text-blue-200' },
      accepted: { text: 'Đã chấp nhận', classes: 'bg-green-200 text-green-800 dark:bg-green-800 dark:text-green-200' },
      rejected: { text: 'Đã từ chối', classes: 'bg-red-200 text-red-800 dark:bg-red-800 dark:text-red-200' },
    };
    const { text, classes } = statusMap[status];
    return <span className={`${baseClasses} ${classes}`}>{text}</span>;
  };
    
  // --- DETAIL VIEW COMPONENTS ---
  const WorkerView = ({ worker }: { worker: Worker }) => (
    <div className="space-y-4">
        <h3 className="text-2xl font-bold text-sky-600 dark:text-sky-400">{worker.name}</h3>
        <p className="text-slate-600 dark:text-slate-300 italic p-3 bg-slate-50 dark:bg-slate-700 rounded-md">{worker.notes}</p>
        <ul className="space-y-3">
            <li className="flex items-center"><Icon path="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" className="w-5 h-5 mr-3 text-slate-500" /><strong>Số điện thoại:</strong><span className="ml-2">{worker.phone}</span></li>
            <li className="flex items-center"><Icon path="M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" className="w-5 h-5 mr-3 text-slate-500" /><strong>Khu vực:</strong><span className="ml-2">{worker.area}</span></li>
            <li className="flex items-center"><Icon path="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" className="w-5 h-5 mr-3 text-slate-500" /><strong>Kinh nghiệm:</strong><span className="ml-2">{worker.experience} năm</span></li>
            <li className="flex items-center"><Icon path="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m-7.5-2.952A9.094 9.094 0 0012 15.75c-2.036 0-3.86-1.02-4.95-2.62m0 0A9.11 9.11 0 0112 12c2.036 0 3.86 1.02 4.95 2.62m0 0A9.094 9.094 0 0018 15.75c2.036 0 3.86-1.02 4.95-2.62m0 0A9.11 9.11 0 0112 12c-2.036 0-3.86-1.02-4.95-2.62M12 12a3 3 0 110-6 3 3 0 010 6z" className="w-5 h-5 mr-3 text-slate-500" /><strong>Quy mô đội:</strong><span className="ml-2">{worker.teamSize} người</span></li>
            <li className="flex items-center"><Icon path="M11.42 15.17L17.25 21M16.5 3.75l-1.47-1.47a2.25 2.25 0 00-3.182 0L3.75 10.5 10.5 17.25l8.25-8.25a2.25 2.25 0 000-3.182z" className="w-5 h-5 mr-3 text-slate-500" /><strong>Trang bị:</strong><span className="ml-2">{worker.hasTools ? 'Có đủ đồ nghề' : 'Cần hỗ trợ'}</span></li>
        </ul>
    </div>
  );
  
   const JobDetailsView = ({ job }: { job: Job }) => (
    <div>
        <h3 className="text-2xl font-bold text-sky-600 dark:text-sky-400 mb-1">{job.task}</h3>
        <p className="font-semibold text-slate-700 dark:text-slate-300">Công trình: {getProjectName(job.projectId)}</p>
        <p className="text-sm text-slate-500 mb-4">Đội thợ: {job.teamName || 'Chưa giao'}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div><strong>Hạn chót:</strong> <span className="text-red-500 font-semibold">{new Date(job.deadline).toLocaleDateString('vi-VN')}</span></div>
            <div><strong>Trạng thái:</strong> {renderStatusBadge(job.status)}</div>
        </div>

        <div className="mb-6">
            <h4 className="font-bold mb-2">Ghi chú công việc</h4>
            <p className="bg-slate-100 dark:bg-slate-700 p-3 rounded-lg">{job.notes}</p>
        </div>

        {job.checklist && job.checklist.length > 0 && (
            <div className="mb-6">
                <h4 className="font-bold mb-2">Checklist</h4>
                <ul className="space-y-2">
                    {job.checklist.map(item => (
                        <li key={item.id} className="flex items-center">
                            <input type="checkbox" id={`checklist-${item.id}`} checked={item.completed} onChange={(e) => handleUpdateChecklist(job.id, item.id, e.target.checked)} className="h-5 w-5 rounded border-gray-300 text-sky-600 focus:ring-sky-500" />
                            <label htmlFor={`checklist-${item.id}`} className={`ml-3 ${item.completed ? 'line-through text-slate-500' : 'text-slate-800 dark:text-slate-200'}`}>{item.text}</label>
                        </li>
                    ))}
                </ul>
            </div>
        )}
        
        {job.comments && job.comments.length > 0 && (
             <div className="mb-6">
                <h4 className="font-bold mb-2">Bình luận</h4>
                 <ul className="space-y-3">
                    {job.comments.map(comment => (
                        <li key={comment.id} className="p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                            <p className="font-semibold">{comment.author} <span className="text-xs text-slate-500">({comment.role})</span></p>
                            <p>{comment.text}</p>
                            <p className="text-xs text-slate-400 text-right">{new Date(comment.timestamp).toLocaleString('vi-VN')}</p>
                        </li>
                    ))}
                </ul>
            </div>
        )}
    </div>
  );
  
  const ProjectDetailsView = ({ project }: { project: Project }) => {
    const projectJobs = jobs.filter(j => j.projectId === project.id);
    return (
        <div className="space-y-4">
            <h3 className="text-2xl font-bold text-sky-600 dark:text-sky-400">{project.name}</h3>
            <p className="text-slate-600 dark:text-slate-400">{project.address}</p>
            <div className="flex items-center justify-between">
                <span>{renderStatusBadge(project.status)}</span>
                <span className="font-semibold">{new Date(project.startDate).toLocaleDateString('vi-VN')} - {new Date(project.endDate).toLocaleDateString('vi-VN')}</span>
            </div>
             <div><strong>Khách hàng:</strong> {getClientName(project.clientId)}</div>
             <div><strong>Ngân sách:</strong> {project.budget.toLocaleString('vi-VN')} VNĐ</div>
             <div className="mt-4">
                <h4 className="font-bold mb-2">Các công việc liên quan</h4>
                {projectJobs.length > 0 ? (
                    <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                        {projectJobs.map(job => (
                             <li key={job.id} className="py-2">
                                <p className="font-semibold">{job.task}</p>
                                <div className="flex justify-between items-center text-sm">
                                    <p className="text-slate-500">{job.teamName || "Chưa giao"}</p>
                                    {renderStatusBadge(job.status)}
                                </div>
                             </li>
                        ))}
                    </ul>
                ) : <p className="text-slate-500">Chưa có công việc nào.</p>}
             </div>
        </div>
    );
  };
  
  const PaymentDetailsView = ({ payment }: { payment: Payment }) => (
    <div className="space-y-4">
         <h3 className="text-2xl font-bold text-sky-600 dark:text-sky-400">Thanh toán #{payment.id}</h3>
         <p><strong>Công trình:</strong> {getProjectName(payment.projectId)}</p>
         <p><strong>Đội thợ:</strong> {payment.teamName}</p>
         <div className="my-4 p-4 bg-slate-100 dark:bg-slate-700 rounded-lg">
            <div className="flex justify-between items-center mb-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Giá trị hợp đồng:</span>
                <span className="font-bold text-lg text-sky-600 dark:text-sky-400">{payment.contractAmount.toLocaleString('vi-VN')} VNĐ</span>
            </div>
             <div className="flex justify-between items-center mb-2">
                <span>Đã tạm ứng:</span>
                <span>{payment.advance.toLocaleString('vi-VN')} VNĐ</span>
            </div>
             <div className="flex justify-between items-center">
                <span>Thanh toán cuối:</span>
                <span>{payment.finalPayment.toLocaleString('vi-VN')} VNĐ</span>
            </div>
         </div>
         <div className="flex justify-between items-center">
            <strong>Trạng thái:</strong>
            {renderPaymentStatusBadge(payment.status)}
         </div>
    </div>
  );
  
    const QuoteDetailsView = ({ quote }: { quote: Quote }) => {
        const quoteRef = useRef(null);
        
        const handleExportPdf = () => {
             const { jsPDF } = window.jspdf;
             const input = quoteRef.current;
             if (input) {
                window.html2canvas(input).then((canvas) => {
                    const imgData = canvas.toDataURL('image/png');
                    const pdf = new jsPDF('p', 'mm', 'a4');
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                    pdf.save(`BaoGia-${quote.quoteNumber}.pdf`);
                });
             }
        };

        return (
            <div>
                 <div ref={quoteRef} className="p-4 bg-white dark:bg-slate-800 text-black dark:text-white">
                     <h3 className="text-2xl font-bold text-center mb-4">BÁO GIÁ</h3>
                     <div className="grid grid-cols-2 gap-4 mb-4">
                         <div>
                            <p className="font-bold">{companyProfile.name}</p>
                            <p>{companyProfile.address}</p>
                            <p>MST: {companyProfile.taxCode}</p>
                         </div>
                         <div className="text-right">
                             <p><strong>Số báo giá:</strong> {quote.quoteNumber}</p>
                             <p><strong>Ngày phát hành:</strong> {new Date(quote.issueDate).toLocaleDateString('vi-VN')}</p>
                             <p><strong>Hiệu lực đến:</strong> {new Date(quote.expiryDate).toLocaleDateString('vi-VN')}</p>
                         </div>
                     </div>
                     <div className="mb-4">
                        <h4 className="font-bold">Khách hàng:</h4>
                        <p>{getClientName(quote.clientId)}</p>
                        <p><strong>Công trình:</strong> {getProjectName(quote.projectId)}</p>
                     </div>
                     <table className="w-full table-auto border-collapse border border-slate-300 dark:border-slate-600">
                        <thead>
                            <tr className="bg-slate-100 dark:bg-slate-700">
                                <th className="p-2 border border-slate-300 dark:border-slate-600">Hạng mục</th>
                                <th className="p-2 border border-slate-300 dark:border-slate-600">SL</th>
                                <th className="p-2 border border-slate-300 dark:border-slate-600">Đơn giá</th>
                                <th className="p-2 border border-slate-300 dark:border-slate-600">Thành tiền</th>
                            </tr>
                        </thead>
                        <tbody>
                            {quote.items.map(item => (
                                <tr key={item.id}>
                                    <td className="p-2 border border-slate-300 dark:border-slate-600">{item.item}<br/><small>{item.description}</small></td>
                                    <td className="p-2 border border-slate-300 dark:border-slate-600 text-center">{item.quantity}</td>
                                    <td className="p-2 border border-slate-300 dark:border-slate-600 text-right">{item.unitPrice.toLocaleString('vi-VN')}</td>
                                    <td className="p-2 border border-slate-300 dark:border-slate-600 text-right">{item.total.toLocaleString('vi-VN')}</td>
                                </tr>
                            ))}
                        </tbody>
                     </table>
                     <div className="mt-4 flex justify-end">
                        <div className="w-1/2">
                           <div className="flex justify-between"><p>Cộng:</p><p>{quote.subtotal.toLocaleString('vi-VN')}</p></div>
                           <div className="flex justify-between"><p>VAT (10%):</p><p>{quote.tax.toLocaleString('vi-VN')}</p></div>
                           <hr className="my-2" />
                           <div className="flex justify-between font-bold text-lg"><p>Tổng cộng:</p><p>{quote.total.toLocaleString('vi-VN')} VNĐ</p></div>
                        </div>
                     </div>
                     <div className="mt-4">
                        <h4 className="font-bold">Điều khoản:</h4>
                        <p className="text-sm">{quote.terms}</p>
                     </div>
                 </div>
                 <div className="mt-6 flex justify-between items-center">
                    {renderQuoteStatusBadge(quote.status)}
                    <button onClick={handleExportPdf} className="px-4 py-2 text-sm font-medium text-white bg-sky-600 border border-transparent rounded-md shadow-sm hover:bg-sky-700 flex items-center">
                        <Icon path="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" className="w-5 h-5 mr-2"/>
                        Xuất PDF
                    </button>
                 </div>
            </div>
        )
    };
    
    const ClientDetailsView = ({ client }: { client: Client }) => {
        const clientProjects = projects.filter(p => p.clientId === client.id);
        return (
            <div className="space-y-4">
                <h3 className="text-2xl font-bold text-sky-600 dark:text-sky-400">{client.name}</h3>
                <p><strong>Công ty:</strong> {client.company}</p>
                <p><strong>Email:</strong> {client.email}</p>
                <p><strong>Số điện thoại:</strong> {client.phone}</p>
                 <div className="mt-4">
                    <h4 className="font-bold mb-2">Các công trình đã thực hiện</h4>
                    {clientProjects.length > 0 ? (
                        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                           {clientProjects.map(p => (
                               <li key={p.id} className="py-2">
                                  <p className="font-semibold">{p.name}</p>
                                  <div className="flex justify-between text-sm">
                                      <span>{p.address}</span>
                                      {renderStatusBadge(p.status)}
                                  </div>
                               </li>
                           ))}
                        </ul>
                    ) : <p className="text-slate-500">Chưa có công trình nào.</p>}
                 </div>
            </div>
        );
    };

    const GalleryView = ({ project }: { project: Project }) => {
        const projectPhotos = photos.filter(p => p.projectId === project.id);
        const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
        const [analysisResult, setAnalysisResult] = useState<string>('');
        const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
        
        const handleAnalyze = async (photo: Photo) => {
            setSelectedPhoto(photo);
            setIsAnalyzing(true);
            setAnalysisResult('');
            try {
                const result = await analyzeImageQuality(photo.url, project.name);
                setAnalysisResult(result);
            } catch (error) {
                console.error("Image analysis failed", error);
                setAnalysisResult("Phân tích hình ảnh thất bại. Vui lòng thử lại.");
            } finally {
                setIsAnalyzing(false);
            }
        };

        return (
            <div className="space-y-4">
                 <h3 className="text-2xl font-bold text-sky-600 dark:text-sky-400">Thư viện ảnh: {project.name}</h3>
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {projectPhotos.map(photo => (
                        <div key={photo.id} className="group relative cursor-pointer" onClick={() => setSelectedPhoto(photo)}>
                            <img src={photo.url} alt={photo.description} className="rounded-lg aspect-square object-cover w-full h-full" />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center">
                                <p className="text-white text-center p-2 opacity-0 group-hover:opacity-100 transition-opacity">{photo.description}</p>
                            </div>
                        </div>
                    ))}
                 </div>
                 {selectedPhoto && (
                     <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
                        <div className="bg-white dark:bg-slate-800 rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col md:flex-row overflow-hidden" onClick={e => e.stopPropagation()}>
                           <div className="md:w-2/3 flex-shrink-0">
                                <img src={selectedPhoto.url} alt={selectedPhoto.description} className="w-full h-full object-contain" />
                           </div>
                           <div className="md:w-1/3 p-4 flex flex-col overflow-y-auto">
                                <h4 className="font-bold">{selectedPhoto.description}</h4>
                                <p className="text-sm text-slate-500 mb-4">{new Date(selectedPhoto.date).toLocaleDateString('vi-VN')}</p>
                                <button onClick={() => handleAnalyze(selectedPhoto)} disabled={isAnalyzing} className="w-full px-4 py-2 text-sm font-medium text-white bg-sky-600 border border-transparent rounded-md shadow-sm hover:bg-sky-700 flex items-center justify-center disabled:bg-slate-400">
                                    {isAnalyzing ? <SpinnerIcon /> : <Icon path={icons[NavigationTab.AiAssistant]} className="w-5 h-5 mr-2" />}
                                    Phân tích chất lượng bởi AI
                                </button>
                                <div className="mt-4 text-sm prose dark:prose-invert max-w-full">
                                    {isAnalyzing && <p>Đang phân tích...</p>}
                                    {analysisResult && <div dangerouslySetInnerHTML={{ __html: analysisResult.replace(/\n/g, '<br />') }} />}
                                </div>
                           </div>
                        </div>
                     </div>
                 )}
            </div>
        )
    };

  // --- TAB COMPONENTS ---
  const DashboardTab = () => {
    const stats = [
        { name: 'Công trình đang thi công', value: projects.filter(p => p.status === 'Đang thi công').length, icon: icons[NavigationTab.Projects] },
        { name: 'Công việc trễ hạn', value: jobs.filter(j => j.status === 'Trễ hạn').length, icon: icons[NavigationTab.Jobs] },
        { name: 'Thanh toán quá hạn', value: payments.filter(p => p.status === 'Quá hạn').length, icon: icons[NavigationTab.Financials] },
        { name: 'Đội thợ sẵn sàng', value: workers.length - jobs.filter(j => j.status === 'Đang làm').length, icon: icons[NavigationTab.Workers] },
    ];

    const insightIcons = {
        risk: { icon: "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z", color: "text-red-500" },
        opportunity: { icon: "M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.517l2.74-1.22m0 0l-3.94-3.939M14.25 2.25 12 4.5l2.25 2.25m-3.25 3.25 3.25-3.25", color: "text-green-500" },
        optimization: { icon: "M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75", color: "text-blue-500" },
    };
    
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Tổng quan</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map(stat => (
                    <div key={stat.name} className="bg-white dark:bg-slate-800 p-5 rounded-lg shadow flex items-center space-x-4">
                        <div className="bg-sky-100 dark:bg-sky-900 text-sky-600 dark:text-sky-300 p-3 rounded-full">
                           <Icon path={stat.icon} className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-slate-500 dark:text-slate-400 text-sm">{stat.name}</p>
                            <p className="text-2xl font-bold">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>
            
            <div>
                 <h2 className="text-2xl font-bold mb-4 flex items-center">
                    <Icon path={icons[NavigationTab.AiAssistant]} className="w-6 h-6 mr-2 text-sky-500"/>
                    Phân tích từ AI
                 </h2>
                {isLoading.insights ? (
                    <div className="flex justify-center items-center h-32"><SpinnerIcon className="w-8 h-8"/></div>
                ) : (
                    <div className="space-y-3">
                        {aiInsights.map(insight => (
                            <div key={insight.id} onClick={() => insight.link && handleTabClick(insight.link.tab, insight.link)} className={`bg-white dark:bg-slate-800 p-4 rounded-lg shadow flex items-center space-x-4 ${insight.link ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700' : ''}`}>
                                <Icon path={insightIcons[insight.type].icon} className={`w-8 h-8 flex-shrink-0 ${insightIcons[insight.type].color}`} />
                                <div>
                                    <p className="font-semibold">{insight.text}</p>
                                    {insight.link && <span className="text-xs text-sky-500">Nhấn để xem chi tiết &rarr;</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
  };
  
  const createListTab = (tabName: NavigationTab, items: any[], title: string, subtitleKey: keyof any, renderBadge?: (item: any) => React.ReactNode) => {
    return () => (
      <div>
        <h1 className="text-3xl font-bold mb-6">{tabName}</h1>
        <ul className="bg-white dark:bg-slate-800 rounded-lg shadow divide-y divide-slate-200 dark:divide-slate-700">
            {items.map(item => (
                <li key={item.id} onClick={() => handleViewDetails(item, tabName)} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                    <div className="flex justify-between items-center">
                        <div>
                            <p className="font-semibold text-sky-600 dark:text-sky-400">{item.name || item.task || item.quoteNumber || `Thanh toán #${item.id}`}</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{item[subtitleKey]}</p>
                        </div>
                        {renderBadge && <div>{renderBadge(item)}</div>}
                    </div>
                </li>
            ))}
        </ul>
      </div>
    );
  };

  const ProjectsTab = createListTab(NavigationTab.Projects, projects, 'name', 'address', (item: Project) => renderStatusBadge(item.status));
  const WorkersTab = createListTab(NavigationTab.Workers, workers, 'name', 'area');
  const JobsTab = createListTab(NavigationTab.Jobs, jobs, 'task', 'teamName', (item: Job) => renderStatusBadge(item.status));
  const FinancialsTab = createListTab(NavigationTab.Financials, payments, 'id', 'teamName', (item: Payment) => renderPaymentStatusBadge(item.status));
  const QuotesTab = createListTab(NavigationTab.Quotes, quotes, 'quoteNumber', 'issueDate', (item: Quote) => renderQuoteStatusBadge(item.status));
  const ClientsTab = createListTab(NavigationTab.Clients, clients, 'name', 'company');

  const ChatTab = () => {
    const [currentChat, setCurrentChat] = useState<string | null>(null);
    const [newMessage, setNewMessage] = useState('');
    const chatTeams = useMemo(() => [...new Set(messages.map(m => m.teamName))], [messages]);

    const handleSend = () => {
        if (newMessage.trim() && currentChat) {
            setMessages(prev => [...prev, { id: Date.now(), teamName: currentChat, text: newMessage, sender: 'manager', timestamp: new Date().toISOString() }]);
            setNewMessage('');
        }
    };
    
    return (
        <div className="flex h-[calc(100vh-8rem)]">
            <div className="w-1/3 border-r border-slate-200 dark:border-slate-700">
                <h2 className="p-4 text-xl font-bold border-b border-slate-200 dark:border-slate-700">Đoạn chat</h2>
                <ul>
                    {chatTeams.map(team => (
                        <li key={team} onClick={() => setCurrentChat(team)} className={`p-4 cursor-pointer ${currentChat === team ? 'bg-sky-100 dark:bg-sky-900' : 'hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
                            {team}
                        </li>
                    ))}
                </ul>
            </div>
            <div className="w-2/3 flex flex-col">
                {currentChat ? (
                    <>
                        <div className="p-4 border-b border-slate-200 dark:border-slate-700 font-bold">{currentChat}</div>
                        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                            {messages.filter(m => m.teamName === currentChat).map(msg => (
                                <div key={msg.id} className={`flex ${msg.sender === 'manager' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-xs lg:max-w-md p-3 rounded-lg ${msg.sender === 'manager' ? 'bg-sky-500 text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>
                                        <p>{msg.text}</p>
                                        <p className="text-xs opacity-70 mt-1 text-right">{new Date(msg.timestamp).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="p-4 border-t border-slate-200 dark:border-slate-700 flex">
                            <input value={newMessage} onChange={e => setNewMessage(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleSend()} type="text" placeholder="Nhập tin nhắn..." className="flex-1 px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-sky-500 focus:border-sky-500" />
                            <button onClick={handleSend} className="ml-3 px-4 py-2 text-white bg-sky-600 rounded-md hover:bg-sky-700">Gửi</button>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-500">Chọn một đoạn chat để bắt đầu</div>
                )}
            </div>
        </div>
    );
  };
  
    const JourneyPlannerTab = () => {
        const [startAddress, setStartAddress] = useState(projects[0]?.address || '');
        const [endAddress, setEndAddress] = useState(projects[1]?.address || '');
        const [teamName, setTeamName] = useState(workers[0]?.name || '');
        const [journeyPlan, setJourneyPlan] = useState<JourneyPlan | null>(null);
        const mapContainerRef = useRef<HTMLDivElement>(null);

        useEffect(() => {
            if (mapContainerRef.current && !mapRef.current) {
                mapRef.current = L.map(mapContainerRef.current).setView([10.7769, 106.7009], 12); // Default to HCMC
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                }).addTo(mapRef.current);
                markersRef.current = L.featureGroup().addTo(mapRef.current);
            }
            
            return () => {
                 if (mapRef.current) {
                    mapRef.current.remove();
                    mapRef.current = null;
                 }
            };
        }, []);

        useEffect(() => {
            if (mapRef.current && markersRef.current && journeyPlan) {
                markersRef.current.clearLayers();
                const locationIcons = {
                    start: 'M12 21.75c-4.28 0-8.22-3.47-8.22-7.75S7.72 6.25 12 6.25s8.22 3.47 8.22 7.75S16.28 21.75 12 21.75zm0-10.75a3 3 0 100 6 3 3 0 000-6z',
                    end: 'M8.25 18.75a.75.75 0 01.75-.75h6a.75.75 0 010 1.5h-6a.75.75 0 01-.75-.75zm.75-2.25a.75.75 0 000 1.5h.75a.75.75 0 000-1.5h-.75zm3.75 0a.75.75 0 000 1.5h.75a.75.75 0 000-1.5h-.75zM12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25z',
                    gas: 'M12 3.75a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0112 3.75zM12 8.25a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0112 8.25zM12 12.75a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5a.75.75 0 01.75-.75zM12 17.25a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5a.75.75 0 01.75-.75z',
                    shop: 'M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c.51 0 .962-.344 1.087-.836l2.401-8.25a.75.75 0 00-.73-1.012H5.176c-.51 0-.962.344-1.087.835L2.25 3z',
                    food: 'M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 018.638 5.214l1.913-1.434a.75.75 0 01.9 0l1.913 1.434zM12 6a3 3 0 100 6 3 3 0 000-6z',
                };
                const colors = { start: '#16a34a', end: '#dc2626', gas: '#f97316', shop: '#2563eb', food: '#d946ef'};

                journeyPlan.locations.forEach(loc => {
                    const iconHtml = ReactDOMServer.renderToString(
                      <div className="p-1 rounded-full shadow-lg" style={{ backgroundColor: colors[loc.type] }}>
                        <Icon path={locationIcons[loc.type]} className="w-6 h-6 text-white"/>
                      </div>
                    );
                    const customIcon = L.divIcon({
                        html: iconHtml,
                        className: 'custom-leaflet-icon',
                        iconSize: [32, 32],
                        iconAnchor: [16, 32],
                        popupAnchor: [0, -32]
                    });
                    
                    const marker = L.marker([loc.latitude, loc.longitude], { icon: customIcon })
                        .bindPopup(`<b>${loc.name}</b><br>${loc.address}`);
                    markersRef.current?.addLayer(marker);
                });
                
                const bounds = markersRef.current.getBounds();
                if(bounds.isValid()) {
                    mapRef.current.fitBounds(bounds.pad(0.2));
                }
            }
        }, [journeyPlan]);

        const handlePlan = async (e: React.FormEvent) => {
            e.preventDefault();
            setIsLoading(prev => ({ ...prev, journey: true }));
            setJourneyPlan(null);
            try {
                const res = await planJourney(startAddress, endAddress, teamName);
                const data = JSON.parse(res);
                if (data.locations) {
                    setJourneyPlan(data);
                } else {
                    showToast(data.error || "Không thể tạo kế hoạch.", 'error');
                }
            } catch (err) {
                console.error("Journey planning failed", err);
                showToast("Hoạch định lộ trình thất bại.", 'error');
            } finally {
                setIsLoading(prev => ({ ...prev, journey: false }));
            }
        };

        return (
            <div className="h-full flex flex-col md:flex-row">
                <div className="md:w-1/3 p-4 space-y-4 overflow-y-auto">
                    <h1 className="text-3xl font-bold">Hoạch định lộ trình</h1>
                    <form onSubmit={handlePlan} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium">Điểm đi</label>
                            <input type="text" value={startAddress} onChange={e => setStartAddress(e.target.value)} required className="mt-1 w-full form-input" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium">Điểm đến</label>
                            <input type="text" value={endAddress} onChange={e => setEndAddress(e.target.value)} required className="mt-1 w-full form-input" />
                        </div>
                         <div>
                            <label className="block text-sm font-medium">Đội thợ</label>
                            <select value={teamName} onChange={e => setTeamName(e.target.value)} className="mt-1 w-full form-input">
                                {workers.map(w => <option key={w.id} value={w.name}>{w.name}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading.journey} className="w-full button-primary flex justify-center">
                           {isLoading.journey ? <SpinnerIcon /> : "Lên kế hoạch"}
                        </button>
                    </form>
                    {journeyPlan && (
                        <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: journeyPlan.textPlan }}></div>
                    )}
                </div>
                <div ref={mapContainerRef} className="flex-1 min-h-[300px] md:min-h-0"></div>
            </div>
        )
    };
    
    const ProjectMapTab = () => {
        const mapContainerRef = useRef<HTMLDivElement>(null);
        const mapInstanceRef = useRef<L.Map | null>(null);
        const markersGroupRef = useRef<L.FeatureGroup | null>(null);

        useEffect(() => {
            if (mapContainerRef.current && !mapInstanceRef.current) {
                const map = L.map(mapContainerRef.current).setView([10.7769, 106.7009], 12);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                }).addTo(map);
                mapInstanceRef.current = map;
                markersGroupRef.current = L.featureGroup().addTo(map);
            }

            return () => {
                if (mapInstanceRef.current) {
                    mapInstanceRef.current.remove();
                    mapInstanceRef.current = null;
                }
            };
        }, []);

        useEffect(() => {
            const map = mapInstanceRef.current;
            const markersGroup = markersGroupRef.current;
            if (!map || !markersGroup) return;

            markersGroup.clearLayers();

            const statusColors: Record<ProjectStatus, string> = {
                [ProjectStatus.InProgress]: '#3b82f6', // blue-500
                [ProjectStatus.Completed]: '#22c55e', // green-500
                [ProjectStatus.OnHold]: '#f59e0b',    // amber-500
                [ProjectStatus.Planning]: '#a855f7',  // purple-500
            };

            projects.forEach(project => {
                if (project.latitude && project.longitude) {
                    const iconHtml = ReactDOMServer.renderToString(
                        <div className="p-1 rounded-full shadow-lg" style={{ backgroundColor: statusColors[project.status] }}>
                            <Icon path={icons[NavigationTab.Projects]} className="w-5 h-5 text-white" />
                        </div>
                    );
                    
                    const customIcon = L.divIcon({
                        html: iconHtml,
                        className: 'custom-leaflet-icon',
                        iconSize: [28, 28],
                        iconAnchor: [14, 28],
                        popupAnchor: [0, -28]
                    });

                    const popupContent = `
                        <div class="p-1">
                            <strong class="text-md">${project.name}</strong><br>
                            <small class="text-slate-500">${project.address}</small><br>
                            <span style="font-size: 12px; display: inline-block; margin-top: 4px; padding: 2px 6px; border-radius: 9999px; background-color: ${statusColors[project.status]}33; color: ${statusColors[project.status]}">
                                ${project.status}
                            </span>
                            <br>
                            <button id="view-details-${project.id}" class="text-sky-600 font-semibold text-sm mt-2 hover:underline">Xem chi tiết &rarr;</button>
                        </div>
                    `;

                    const marker = L.marker([project.latitude, project.longitude], { icon: customIcon })
                        .bindPopup(popupContent);
                    
                    marker.on('popupopen', () => {
                        const btn = document.getElementById(`view-details-${project.id}`);
                        if (btn) {
                            btn.onclick = () => handleViewDetails(project, NavigationTab.Projects);
                        }
                    });
                    
                    markersGroup.addLayer(marker);
                }
            });

            if (projects.length > 0) {
                const bounds = markersGroup.getBounds();
                if (bounds.isValid()) {
                    map.fitBounds(bounds.pad(0.1));
                }
            }
        }, [projects]);


        return (
             <div className="h-full flex flex-col">
                <h1 className="text-3xl font-bold p-6 pb-0">Bản đồ công trình</h1>
                <div ref={mapContainerRef} className="flex-1 w-full h-full rounded-lg shadow-md m-6 mt-4"></div>
            </div>
        );
    };
    
    const AiAssistantTab = () => {
        const [formData, setFormData] = useState({
            projectName: '',
            description: '',
            userRole: 'Quản lý dự án',
            recipient: 'Trưởng nhóm kỹ thuật',
            purpose: ['Báo cáo tiến độ cho cấp trên'],
            questions: {
                progress: true,
                milestones: false,
                eta: true,
                blockers: true,
                remainingScope: false,
                needsSupport: false,
            },
            channel: 'Email',
            tone: 'Chuyên nghiệp và trang trọng',
            deadline: '',
        });
        const [generatedMessage, setGeneratedMessage] = useState('');

        const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
            const { name, value } = e.target;
            setFormData(prev => ({ ...prev, [name]: value }));
        };
        
        const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const { name, checked, type } = e.target;
            if (type === 'checkbox' && name === 'purpose') {
                 setFormData(prev => {
                     const purposes = prev.purpose.includes(e.target.value) 
                        ? prev.purpose.filter(p => p !== e.target.value)
                        : [...prev.purpose, e.target.value];
                     return {...prev, purpose: purposes};
                 })
            } else {
                 setFormData(prev => ({
                    ...prev,
                    questions: {
                        ...prev.questions,
                        [name]: checked
                    }
                }));
            }
        };

        const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            setIsLoading(prev => ({ ...prev, messageGen: true }));
            setGeneratedMessage('');
            try {
                const result = await generateStatusUpdateMessage(formData);
                setGeneratedMessage(result);
            } catch (err) {
                console.error(err);
                showToast('Tạo thông điệp thất bại', 'error');
            } finally {
                setIsLoading(prev => ({ ...prev, messageGen: false }));
            }
        };
        
        return (
            <div className="p-6">
                <h1 className="text-3xl font-bold mb-6">Trợ lý ảo AI - Soạn thảo thông điệp</h1>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Form sections */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Left Column */}
                        <div className="space-y-4 bg-white dark:bg-slate-800 p-4 rounded-lg shadow">
                            <h3 className="font-bold text-lg">1. Thông tin cơ bản</h3>
                            <input name="projectName" placeholder="Tên công việc/dự án" onChange={handleFormChange} className="w-full form-input" required />
                            <textarea name="description" placeholder="Mô tả ngắn gọn (nếu cần)" onChange={handleFormChange} className="w-full form-input"></textarea>
                            
                            <h3 className="font-bold text-lg">2. Người gửi &amp; người nhận</h3>
                            <input name="userRole" value={formData.userRole} placeholder="Vai trò của bạn" onChange={handleFormChange} className="w-full form-input" />
                            <input name="recipient" value={formData.recipient} placeholder="Bạn muốn gửi tới ai?" onChange={handleFormChange} className="w-full form-input" />
                            
                             <h3 className="font-bold text-lg">3. Mục đích</h3>
                            {['Báo cáo tiến độ cho cấp trên', 'Lập kế hoạch bước tiếp theo', 'Đánh giá rủi ro', 'Cập nhật cá nhân/nhóm'].map(p => (
                                <label key={p} className="flex items-center"><input type="checkbox" name="purpose" value={p} checked={formData.purpose.includes(p)} onChange={handleCheckboxChange} className="mr-2 h-4 w-4" /> {p}</label>
                            ))}
                        </div>
                        {/* Right Column */}
                         <div className="space-y-4 bg-white dark:bg-slate-800 p-4 rounded-lg shadow">
                             <h3 className="font-bold text-lg">4. Nội dung cần hỏi</h3>
                            {Object.entries({progress: 'Tiến độ hiện tại (%)', milestones: 'Các mốc đã đạt được', eta: 'Thời gian hoàn thành dự kiến', blockers: 'Các trở ngại/rủi ro', remainingScope: 'Phạm vi còn lại', needsSupport: 'Vấn đề cần hỗ trợ'}).map(([key, label]) => (
                                <label key={key} className="flex items-center"><input type="checkbox" name={key} checked={(formData.questions as any)[key]} onChange={handleCheckboxChange} className="mr-2 h-4 w-4" /> {label}</label>
                            ))}
                            <h3 className="font-bold text-lg">5. Định dạng &amp; Ngữ điệu</h3>
                            <select name="channel" value={formData.channel} onChange={handleFormChange} className="w-full form-input">
                                <option>Email</option><option>Tin nhắn Slack/Teams</option><option>Câu hỏi trực tiếp</option>
                            </select>
                            <select name="tone" value={formData.tone} onChange={handleFormChange} className="w-full form-input">
                                <option>Chuyên nghiệp và trang trọng</option><option>Thân thiện và trực tiếp</option><option>Khẩn cấp</option>
                            </select>
                            <input name="deadline" type="text" placeholder="Thời hạn phản hồi (vd: cuối ngày mai)" onChange={handleFormChange} className="w-full form-input" />
                         </div>
                    </div>
                    <button type="submit" disabled={isLoading.messageGen} className="w-full button-primary flex justify-center items-center text-lg py-3">
                        {isLoading.messageGen ? <SpinnerIcon /> : "Tạo thông điệp"}
                    </button>
                </form>
                {generatedMessage && (
                    <div className="mt-6 bg-white dark:bg-slate-800 p-4 rounded-lg shadow">
                         <h3 className="font-bold text-lg mb-2">Thông điệp được tạo:</h3>
                         <pre className="whitespace-pre-wrap font-sans bg-slate-100 dark:bg-slate-700 p-4 rounded">{generatedMessage}</pre>
                         <button onClick={() => navigator.clipboard.writeText(generatedMessage).then(() => showToast('Đã sao chép!', 'success'))} className="mt-4 button-secondary">Sao chép</button>
                    </div>
                )}
            </div>
        );
    };

    const SettingsTab = () => {
        const [isEditingProfile, setIsEditingProfile] = useState(false);
        const [profileData, setProfileData] = useState(companyProfile);

        const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setProfileData(prev => ({...prev, [e.target.name]: e.target.value }));
        }

        const handleProfileSave = () => {
            handleSaveProfile(profileData);
            setIsEditingProfile(false);
        }

        return (
            <div className="p-6 space-y-8">
                <h1 className="text-3xl font-bold">Cài đặt</h1>
                {/* Company Profile */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold">Thông tin công ty</h2>
                        {isEditingProfile ? (
                            <div className="space-x-2">
                                <button onClick={() => setIsEditingProfile(false)} className="button-secondary">Hủy</button>
                                <button onClick={handleProfileSave} className="button-primary">Lưu</button>
                            </div>
                        ) : (
                            <button onClick={() => setIsEditingProfile(true)} className="button-primary">Chỉnh sửa</button>
                        )}
                    </div>
                    {isEditingProfile ? (
                        <div className="space-y-4">
                           <input name="name" value={profileData.name} onChange={handleProfileChange} placeholder="Tên công ty" className="w-full form-input" />
                           <textarea name="address" value={profileData.address} onChange={handleProfileChange} placeholder="Địa chỉ" className="w-full form-input"></textarea>
                           <input name="taxCode" value={profileData.taxCode} onChange={handleProfileChange} placeholder="Mã số thuế" className="w-full form-input" />
                           <input name="bankInfo" value={profileData.bankInfo} onChange={handleProfileChange} placeholder="Thông tin ngân hàng" className="w-full form-input" />
                        </div>
                    ) : (
                         <div className="space-y-2">
                            <p><strong>Tên:</strong> {companyProfile.name}</p>
                            <p><strong>Địa chỉ:</strong> {companyProfile.address}</p>
                            <p><strong>MST:</strong> {companyProfile.taxCode}</p>
                            <p><strong>Ngân hàng:</strong> {companyProfile.bankInfo}</p>
                         </div>
                    )}
                </div>
                {/* User Management */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow">
                     <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold">Quản lý người dùng</h2>
                        <button onClick={() => handleOpenUserModal()} className="button-primary">Thêm người dùng</button>
                    </div>
                    <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                        {internalUsers.map(user => (
                            <li key={user.id} className="py-3 flex justify-between items-center">
                                <div>
                                    <p className="font-semibold">{user.email}</p>
                                    <p className="text-sm text-slate-500">{user.role}</p>
                                </div>
                                <div className="space-x-2">
                                    <button onClick={() => handleOpenUserModal(user)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded">Sửa</button>
                                    <button onClick={() => handleDeleteUser(user.id)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900 rounded">Xóa</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        )
    }

    const GalleryTab = () => (
        <div>
            <h1 className="text-3xl font-bold mb-6">Thư viện ảnh</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map(project => (
                    <div key={project.id} onClick={() => { setSelectedItem({ type: 'gallery', project }); openModal(<GalleryView project={project} />); }} className="bg-white dark:bg-slate-800 rounded-lg shadow overflow-hidden cursor-pointer group">
                        <div className="h-40 bg-cover bg-center" style={{backgroundImage: `url(${photos.find(p => p.projectId === project.id)?.url || 'https://via.placeholder.com/400x200?text=No+Image'})`}}></div>
                        <div className="p-4">
                            <h3 className="font-bold text-lg group-hover:text-sky-500">{project.name}</h3>
                            <p className="text-sm text-slate-500">{photos.filter(p => p.projectId === project.id).length} ảnh</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
    
    const ReviewsTab = () => (
        <div>
            <h1 className="text-3xl font-bold mb-6">Đánh giá đội thợ</h1>
             <div className="space-y-4">
                {evaluations.map(e => (
                    <div key={e.id} className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow">
                        <div className="flex justify-between items-start">
                           <div>
                              <p className="font-bold text-lg text-sky-600 dark:text-sky-400">{e.teamName}</p>
                              <p className="text-sm text-slate-500">Công trình: {getProjectName(e.projectId)}</p>
                           </div>
                           <div className="text-right text-sm">
                                <p>Thái độ: {e.attitude}/5</p>
                                <p>Tiến độ: {e.progress}/5</p>
                                <p>Tay nghề: {e.skill}/5</p>
                           </div>
                        </div>
                        <p className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 italic">"{e.notes}"</p>
                    </div>
                ))}
             </div>
        </div>
    );
    
    const ReportsTab = () => {
        const [analysis, setAnalysis] = useState('');
        
        useEffect(() => {
            setIsLoading(prev => ({...prev, report: true}));
            analyzeTeamPerformance(evaluations).then(res => {
                setAnalysis(res);
            }).catch(err => {
                 setAnalysis('Lỗi khi phân tích.');
                 console.error(err);
            }).finally(() => {
                setIsLoading(prev => ({...prev, report: false}));
            })
        }, []);
        
        return (
             <div>
                <h1 className="text-3xl font-bold mb-6">Báo cáo & Phân tích</h1>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow">
                    <h2 className="text-xl font-bold mb-4">Phân tích hiệu suất đội thợ bởi AI</h2>
                    {isLoading.report ? (
                        <div className="flex justify-center p-8"><SpinnerIcon className="w-10 h-10" /></div>
                    ) : (
                        <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: analysis.replace(/\n/g, '<br />') }}></div>
                    )}
                 </div>
            </div>
        );
    }
  

  const renderActiveTab = () => {
    switch (activeTab) {
      case NavigationTab.Dashboard: return <DashboardTab />;
      case NavigationTab.Projects: return <ProjectsTab />;
      case NavigationTab.ProjectMap: return <ProjectMapTab />;
      case NavigationTab.Workers: return <WorkersTab />;
      case NavigationTab.Jobs: return <JobsTab />;
      case NavigationTab.Financials: return <FinancialsTab />;
      case NavigationTab.Quotes: return <QuotesTab />;
      case NavigationTab.Chat: return <ChatTab />;
      case NavigationTab.JourneyPlanner: return <JourneyPlannerTab />;
      case NavigationTab.AiAssistant: return <AiAssistantTab />;
      case NavigationTab.Settings: return <SettingsTab />;
      case NavigationTab.Gallery: return <GalleryTab />;
      case NavigationTab.Reviews: return <ReviewsTab />;
      case NavigationTab.Reports: return <ReportsTab />;
      case NavigationTab.Clients: return <ClientsTab />;
      default: return <div className="p-6"><h1 className="text-3xl font-bold">{activeTab}</h1><p>Nội dung đang được xây dựng.</p></div>;
    }
  };

  const navStructure: (NavItemType | NavGroup)[] = [
    { type: 'item', tab: NavigationTab.Dashboard, icon: icons[NavigationTab.Dashboard] },
    { type: 'item', tab: NavigationTab.Notifications, icon: icons[NavigationTab.Notifications] },
    {
        type: 'group',
        name: 'Quản lý',
        icon: 'M3.75 3v11.25A2.25 2.25 0 006 16.5h12A2.25 2.25 0 0020.25 14.25V3.75m-16.5 0h16.5',
        tabs: [
            { type: 'item', tab: NavigationTab.Projects, icon: icons[NavigationTab.Projects] },
            { type: 'item', tab: NavigationTab.ProjectMap, icon: icons[NavigationTab.ProjectMap] },
            { type: 'item', tab: NavigationTab.Jobs, icon: icons[NavigationTab.Jobs] },
            { type: 'item', tab: NavigationTab.Workers, icon: icons[NavigationTab.Workers] },
            { type: 'item', tab: NavigationTab.Clients, icon: icons[NavigationTab.Clients] },
        ]
    },
     {
        type: 'group',
        name: 'Kinh doanh',
        icon: 'M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.75A.75.75 0 013 4.5h.75m0 0a.75.75 0 01.75.75v.75h.75a.75.75 0 010 1.5h-.75v.75a.75.75 0 01-.75.75h-.75a.75.75 0 01-.75-.75v-.75A.75.75 0 012.25 9h.75A.75.75 0 013.75 8.25v-.75a3 3 0 013-3h1.5a.75.75 0 01.75.75v.75m0 0v.375c0 .621.504 1.125 1.125 1.125h1.5a1.125 1.125 0 011.125-1.125v-.375m0 0a3 3 0 013 3V15m-6 0v-1.5a1.5 1.5 0 013 0v1.5m0 0a1.5 1.5 0 01-1.5 1.5h-1.5a1.5 1.5 0 01-1.5-1.5m0 0h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
        tabs: [
            { type: 'item', tab: NavigationTab.Quotes, icon: icons[NavigationTab.Quotes] },
            { type: 'item', tab: NavigationTab.Financials, icon: icons[NavigationTab.Financials] },
        ]
    },
     {
        type: 'group',
        name: 'Công cụ',
        icon: 'M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h6M9 12h6m-6 5.25h6M5.25 6h.008v.008H5.25V6zm.75 0v.008h.008V6h-.008zm0 5.25v.008h.008v-.008h-.008zm0 5.25v.008h.008v-.008h-.008zm-1.5 5.25h.008v.008H4.5v-.008zm13.5-5.25h.008v.008h-.008V12zm.75 0v.008h.008V12h-.008zm0 5.25v.008h.008v-.008h-.008zm0-10.5v.008h.008V6.75h-.008z',
        tabs: [
            { type: 'item', tab: NavigationTab.Chat, icon: icons[NavigationTab.Chat] },
            { type: 'item', tab: NavigationTab.JourneyPlanner, icon: icons[NavigationTab.JourneyPlanner] },
            { type: 'item', tab: NavigationTab.Reports, icon: icons[NavigationTab.Reports] },
            { type: 'item', tab: NavigationTab.AiAssistant, icon: icons[NavigationTab.AiAssistant] },
        ]
    },
    {
        type: 'group',
        name: 'Chất lượng',
        icon: 'M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.324l5.58.513a.563.563 0 01.31.95l-4.232 3.583a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.232-3.582a.562.562 0 01.31-.95l5.58-.513a.563.563 0 00.475-.324L11.48 3.5z',
        tabs: [
             { type: 'item', tab: NavigationTab.Gallery, icon: icons[NavigationTab.Gallery] },
             { type: 'item', tab: NavigationTab.Reviews, icon: icons[NavigationTab.Reviews] },
        ]
    },
    { type: 'item', tab: NavigationTab.Settings, icon: icons[NavigationTab.Settings] },
  ];

  return (
    <div className={`flex h-screen bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200`}>
      {renderToast()}
      <Modal>{modalContent}</Modal>
      {/* Sidebar */}
      <aside className={`bg-white dark:bg-slate-800 shadow-lg fixed md:relative z-20 h-full w-64 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300 ease-in-out`}>
          <div className="p-4 flex items-center space-x-2 border-b border-slate-200 dark:border-slate-700">
              <div className="bg-sky-500 rounded-md p-2">
                 <Icon path="M3.75 3v11.25A2.25 2.25 0 006 16.5h12A2.25 2.25 0 0020.25 14.25V3.75M3.75 3h16.5" className="w-6 h-6 text-white"/>
              </div>
              <h1 className="text-xl font-bold">Amador</h1>
          </div>
          <nav className="p-2 space-y-1">
              {navStructure.map((navItem, index) => {
                  if (navItem.type === 'item') {
                      return (
                          <a key={navItem.tab} href="#" onClick={() => handleTabClick(navItem.tab)} className={`flex items-center space-x-3 px-3 py-2.5 rounded-md text-sm font-medium ${activeTab === navItem.tab ? 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-200' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                              <Icon path={navItem.icon} className="w-5 h-5"/>
                              <span>{navItem.tab}</span>
                              {navItem.tab === NavigationTab.Notifications && unreadNotifsCount > 0 && <span className="ml-auto bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">{unreadNotifsCount}</span>}
                          </a>
                      )
                  }
                  if (navItem.type === 'group') {
                    return (
                        <div key={navItem.name} className="pt-2">
                            <h3 className="px-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider">{navItem.name}</h3>
                            <div className="mt-1 space-y-1">
                                {navItem.tabs.map(tabItem => (
                                    <a key={tabItem.tab} href="#" onClick={() => handleTabClick(tabItem.tab)} className={`flex items-center space-x-3 px-3 py-2.5 rounded-md text-sm font-medium ${activeTab === tabItem.tab ? 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-200' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                                      <Icon path={tabItem.icon} className="w-5 h-5"/>
                                      <span>{tabItem.tab}</span>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )
                  }
                  return null;
              })}
          </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white dark:bg-slate-800 shadow-sm p-4 flex justify-between items-center">
            <div className="flex items-center">
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="md:hidden mr-4 text-slate-500 dark:text-slate-400">
                    <Icon path="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" className="w-6 h-6"/>
                </button>
                <form onSubmit={handleSearch} className="relative w-64">
                    <input type="text" placeholder="Tìm kiếm AI..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700" />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Icon path="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" className="w-5 h-5 text-slate-400"/>
                    </div>
                </form>
            </div>
            <div className="flex items-center space-x-4">
                <button onClick={() => setIsDarkMode(!isDarkMode)} className="text-slate-500 dark:text-slate-400">
                    <Icon path={isDarkMode ? "M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" : "M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"} className="w-6 h-6"/>
                </button>
                {/* User Profile Dropdown could go here */}
                 <div className="flex items-center space-x-2">
                     <div className="w-8 h-8 rounded-full bg-sky-200 text-sky-700 flex items-center justify-center font-bold">{currentUser.email.charAt(0).toUpperCase()}</div>
                     <span className="hidden md:block text-sm">{currentUser.email}</span>
                 </div>
            </div>
        </header>
        
        {/* Search Results Overlay */}
        {searchResults.length > 0 && (
            <div className="absolute top-16 left-0 md:left-20 z-10 bg-white dark:bg-slate-800 shadow-lg rounded-b-lg w-full max-w-md p-4">
                <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                    {searchResults.map(result => (
                        <li key={`${result.type}-${result.id}`} onClick={() => { handleTabClick(result.link.tab, result.link); setSearchResults([]); setSearchTerm('') }} className="py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700">
                            <p className="font-semibold">{result.title} <span className="text-xs font-normal text-slate-500">({result.type})</span></p>
                            <p className="text-sm text-slate-500">{result.subtitle}</p>
                        </li>
                    ))}
                </ul>
            </div>
        )}
        
        <main className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-900">
          {renderActiveTab()}
        </main>
      </div>
    </div>
  );
};

export default App;
