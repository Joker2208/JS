export type UserRole =
| "supervisor"
| "safety"
| "client"
| "planner"
| "manager"
| "superadmin"

export interface AuthUser {
    uid: string,
    email: string
}

export interface Site {
    id: string,
    name: string,
    location?: string,
    lat?: number,
    lng?: number,
    createdAt?: number
}

export interface SiteUpdate {
    id: string,
    text: string,
    authorName?: string,
    authorEmail?: string,
    authorRole?: UserRole | "",
    sensitive?: boolean,
    createdAt?: number,
    editedAt?: number,
    editPending?: boolean;
    authorUid?: string;
    pendingEdit?: {
        text: string;
        requestedBy?: string;
        requestedByEmail?: string;
        requestedAt?: number;
        authorApproved?: boolean;
        authorApprovedBy?: string;
        managerApproved?: boolean;
        managerApprovedBy?: string;
    };
}

export interface SiteMedia {
    id: string,
    url: string,
    fileName: string,
    fileType?: string,
    caption?: string,
    uploadedBy?: string,
    uploadedRole?: UserRole | "",
    managerApproved?: boolean,
    approvedBy?: string,
    approvedAt?: number,
    createdAt?: number
}

export interface SiteProgress {
    id: string,
    trade: string,
    workersCount: number,
    activity: string,
    percentComplete: number,
    status: string,
    date?: string,
    authorName?: string,
    authorRole?: UserRole | "",
    createdAt?: number;
    loggedBy?: string;
}

export interface SafetyRequest {
    id: string,
    itemName: string,
    quantity?: string | number,
    priority?: string,
    status: string,
    requestedBy?: string,
    requestedRole?: UserRole | "",
    reviewedBy?: string,
    createdAt?: number
}

export interface SafetyMeasure {
    id: string,
    title: string,
    decision?: string,
    approved?: boolean,
    approvedBy?: string,
    approvedAt?: number,
    createdAt?: number;
    createdBy?: string;
}

export interface PublishedReport {
    reportDate: string,
    siteName: string,
    approvedBy: string,
    approvedAt: string,
    managerNote: string,
    labourAndProgress?: Omit<SiteProgress, "id"> [],
    publicUpdates?: Pick<SiteUpdate, "text" | "authorName" | "authorRole" | "createdAt">[],
    safetySummary?: Pick<SafetyMeasure, "id" | "title" | "decision" | "approvedBy">[],
}

export interface AuditEntry {
    action: string,
    actor: string,
    role: string,
    timestamp: string,
    itemId?: string,
    note?: string
}