
export enum UserRole {
  CLIENT = 'CLIENT',
  FREELANCER = 'FREELANCER',
  ADMIN = 'ADMIN'
}

export enum AccountStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED'
}

export enum JobStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  DISPUTED = 'DISPUTED',
  PAID = 'PAID'
}

export enum OrderStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  DELIVERED = 'DELIVERED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  DISPUTED = 'DISPUTED',
  REVISION = 'REVISION'
}

export type Language = 'en' | 'ur' | 'ks';

// District type for valley regions
export type District = 
  | 'Srinagar' | 'Budgam' | 'Ganderbal' | 'Anantnag' 
  | 'Pulwama' | 'Kulgam' | 'Shopian' | 'Baramulla' 
  | 'Kupwara' | 'Bandipora';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'payment' | 'message' | 'order' | 'system';
  read: boolean;
  timestamp: number;
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  timestamp: number;
}

export interface TimeLog {
  id: string;
  orderId: string;
  description: string;
  durationMinutes: number;
  timestamp: number;
}

export interface Contract {
  id: string;
  orderId: string;
  terms: string;
  signedByClient: boolean;
  signedByFreelancer: boolean;
  signedAt?: number;
}

export interface ForumPost {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  category: string;
  likes: number;
  replies: number;
  timestamp: number;
}

export interface SkillEndorsement {
  skill: string;
  endorserName: string;
  endorserId: string;
}

export interface Review {
  id: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  date: string;
  endorsedSkills?: string[];
}

export interface PortfolioItem {
  id: string;
  title: string;
  image: string;
  description?: string;
  link?: string;
}

export interface Proposal {
  id: string;
  jobId: string;
  freelancerId: string;
  freelancerName: string;
  freelancerAvatar: string;
  bidAmount: number;
  coverLetter: string;
  estimatedDays: number;
  timestamp: number;
}

// Chat message interface for real-time interaction
export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: number;
  type: 'text' | 'audio' | 'location';
  isFraud?: boolean;
  translatedContent?: string;
  locationData?: { lat: number, lng: number };
}

// Order interface for Escrow management
export interface Order {
  id: string;
  freelancerId: string;
  clientId: string;
  serviceId?: string;
  amount: number;
  commission: number;
  status: OrderStatus;
  createdAt: number;
  escrowReleased: boolean;
  deliveryNote?: string;
  disputeReason?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: AccountStatus;
  avatar: string;
  location: string;
  rating: number;
  isVerified: boolean;
  isIdentityVerified: boolean;
  walletBalance: number;
  totalEarnings: number;
  jobsCompleted: number;
  bio: string;
  joinedDate: string;
  skills: string[];
  endorsements?: SkillEndorsement[];
  portfolio?: PortfolioItem[];
  reviews?: Review[];
  referralCode?: string;
  referredBy?: string;
}

export interface ServiceListing {
  id: string;
  freelancerId: string;
  freelancerName: string;
  title: string;
  category: string;
  description: string;
  price: number; 
  thumbnails: string[]; 
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  revisions?: number;
  tags?: string[];
}

// Job post interface including proposalsCount for dashboard metrics
export interface JobPost {
  id: string;
  clientId: string;
  title: string;
  description: string;
  budget: number;
  deadline: string;
  category: string;
  location: string;
  proposalsCount: number;
  status: JobStatus;
}
