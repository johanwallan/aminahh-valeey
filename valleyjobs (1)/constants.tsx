
import { ServiceListing, JobPost, UserRole, JobStatus, District, User, AccountStatus } from './types';

export const THEME = {
  primary: '#2D5A27', // Chinar Green
  secondary: '#F4A460', // Saffron Gold
  background: '#F8FAF9',
  accent: '#1E293B'
};

export const DISTRICTS: District[] = [
  'Srinagar', 'Budgam', 'Ganderbal', 'Anantnag', 
  'Pulwama', 'Kulgam', 'Shopian', 'Baramulla', 
  'Kupwara', 'Bandipora'
];

// Added missing status property to match User interface
export const MOCK_FREELANCER: User = {
  id: 'f1',
  email: 'aariz.wani@example.com',
  name: 'Aariz Wani',
  role: UserRole.FREELANCER,
  status: AccountStatus.ACTIVE,
  avatar: 'https://i.pravatar.cc/150?u=f1',
  location: 'Srinagar',
  rating: 4.9,
  isVerified: true,
  isIdentityVerified: true,
  walletBalance: 0,
  skills: ['Pashmina Design', 'Pattern Making', 'Hand Embroidery', 'Textile Arts'],
  bio: 'Professional textile designer with over 15 years of experience in authentic Kashmiri handicrafts. Specialized in Kani and Sozni shawls.',
  joinedDate: 'Jan 2022',
  totalEarnings: 450000,
  jobsCompleted: 87,
  portfolio: [
    { id: 'p1', title: 'Sozni Shawl Detail', image: 'https://picsum.photos/seed/sozni/400/300' },
    { id: 'p2', title: 'Kani Weave Pattern', image: 'https://picsum.photos/seed/kani/400/300' },
    { id: 'p3', title: 'Traditional Motif', image: 'https://picsum.photos/seed/motif/400/300' }
  ],
  reviews: [
    { id: 'r1', reviewerId: 'c1', reviewerName: 'Sahil Rashid', rating: 5, comment: 'Exceptional work on the custom shawl designs. Truly a master of his craft.', date: '2 weeks ago' },
    { id: 'r2', reviewerId: 'c2', reviewerName: 'Arifa Jan', rating: 4, comment: 'Great attention to detail and traditional patterns.', date: '1 month ago' }
  ]
};

// Added missing status property to match User interface
export const MOCK_CLIENT: User = {
  id: 'c1',
  email: 'sahil.rashid@example.com',
  name: 'Sahil Rashid',
  role: UserRole.CLIENT,
  status: AccountStatus.ACTIVE,
  avatar: 'https://i.pravatar.cc/150?u=c1',
  location: 'Srinagar',
  rating: 5.0,
  isVerified: true,
  isIdentityVerified: true,
  walletBalance: 50000,
  totalEarnings: 0,
  reviews: [],
  skills: [],
  bio: 'Entrepreneur based in Srinagar, focused on taking Kashmiri saffron and handicrafts to the global market.',
  joinedDate: 'Mar 2023',
  jobsCompleted: 12
};

export const MOCK_SERVICES: ServiceListing[] = [
  {
    id: 's1',
    freelancerId: 'f1',
    freelancerName: 'Aariz Wani',
    title: 'Professional Pashmina Design & Pattern Making',
    category: 'Textile Design',
    description: 'Specializing in traditional Kani and Sozni patterns for authentic pashmina shawls.',
    price: 5000,
    deliveryTime: '5 days',
    thumbnails: ['https://picsum.photos/seed/pashmina/400/300', 'https://picsum.photos/seed/wool/400/300'],
    rating: 4.9,
    reviewCount: 124
  },
  {
    id: 's2',
    freelancerId: 'f2',
    freelancerName: 'Zoya Khan',
    title: 'Modern UI/UX Design for Local Businesses',
    category: 'Digital Design',
    description: 'Helping Kashmiri startups grow with world-class digital interfaces.',
    price: 8000,
    deliveryTime: '7 days',
    thumbnails: ['https://picsum.photos/seed/design/400/300'],
    rating: 4.8,
    reviewCount: 89
  },
  {
    id: 's3',
    freelancerId: 'f3',
    freelancerName: 'Muneeb Bhat',
    title: 'HD Drone Cinematography of Dal Lake',
    category: 'Photography',
    description: 'Capture the beauty of our valley with high-resolution aerial footage.',
    price: 3500,
    deliveryTime: '2 days',
    thumbnails: ['https://picsum.photos/seed/drone/400/300'],
    rating: 5.0,
    reviewCount: 45
  }
];

export const MOCK_JOBS: JobPost[] = [
  {
    id: 'j1',
    clientId: 'c1',
    title: 'E-commerce Website for Saffron Export',
    description: 'Looking for a developer to build a Shopify store for exporting pure Pampore saffron globally.',
    budget: 45000,
    deadline: '2024-06-15',
    category: 'Development',
    location: 'Srinagar',
    proposalsCount: 12,
    status: JobStatus.OPEN
  },
  {
    id: 'j2',
    clientId: 'c2',
    title: 'Urdu to English Translation for Legal Docs',
    description: 'Need a certified translator for land documents translation.',
    budget: 2000,
    deadline: '2024-05-20',
    category: 'Writing',
    location: 'Baramulla',
    proposalsCount: 5,
    status: JobStatus.OPEN
  }
];