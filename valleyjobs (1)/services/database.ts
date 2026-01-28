
import { 
  User, JobPost, ServiceListing, Order, OrderStatus, 
  UserRole, Notification, Transaction, Review, 
  AccountStatus, SkillEndorsement, TimeLog, 
  Contract, ForumPost 
} from '../types';
import { MOCK_JOBS, MOCK_SERVICES } from '../constants';
import { supabase } from './supabase';

const DB_PREFIX = 'vj_v5_';
const MASTER_ADMIN_ID = '7417df65-9a7a-48a8-b4aa-96fac5266dd9';

export const db = {
  get: (key: string) => {
    const data = localStorage.getItem(DB_PREFIX + key);
    return data ? JSON.parse(data) : null;
  },
  set: (key: string, value: any) => {
    localStorage.setItem(DB_PREFIX + key, JSON.stringify(value));
  },

  mapProfileToUser(profile: any): User {
    const role = profile.id === MASTER_ADMIN_ID ? UserRole.ADMIN : (profile.role as UserRole);
    const status = profile.id === MASTER_ADMIN_ID ? AccountStatus.ACTIVE : (profile.status as AccountStatus || AccountStatus.PENDING);
    
    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      role: role,
      status: status,
      avatar: profile.avatar || `https://i.pravatar.cc/150?u=${profile.id}`,
      location: profile.location || 'Kashmir',
      rating: profile.rating || 5.0,
      isVerified: profile.is_verified ?? true,
      isIdentityVerified: profile.is_identity_verified ?? false,
      walletBalance: profile.wallet_balance || 0,
      totalEarnings: profile.total_earnings || 0,
      jobsCompleted: profile.jobs_completed || 0,
      bio: profile.bio || '',
      joinedDate: profile.joined_date || 'Jan 2024',
      skills: profile.skills || [],
      endorsements: Array.isArray(profile.endorsements) ? profile.endorsements : [],
      reviews: Array.isArray(profile.reviews) ? profile.reviews : [],
      portfolio: Array.isArray(profile.portfolio) ? profile.portfolio : [],
      referralCode: profile.referral_code || `VJ-${profile.id.substring(0, 4).toUpperCase()}`
    } as User;
  },

  async init() {
    if (!this.get('services')) this.set('services', MOCK_SERVICES);
    if (!this.get('jobs')) this.set('jobs', MOCK_JOBS);
    if (!this.get('orders')) this.set('orders', []);
    if (!this.get('notifications')) this.set('notifications', []);
    if (!this.get('transactions')) this.set('transactions', []);
    if (!this.get('users_list')) this.set('users_list', []);
    if (!this.get('time_logs')) this.set('time_logs', []);
    if (!this.get('contracts')) this.set('contracts', []);
    if (!this.get('forum_posts')) this.set('forum_posts', []);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        return await this.syncCurrentUser(session.user.id);
      }
    } catch (err) {
      console.warn("Cloud connection failed.");
    }
    return this.getCurrentUser();
  },

  // Time Tracking
  getTimeLogs(orderId: string): TimeLog[] {
    const logs = this.get('time_logs') || [];
    return logs.filter((l: TimeLog) => l.orderId === orderId);
  },
  addTimeLog(log: TimeLog) {
    const logs = this.get('time_logs') || [];
    logs.unshift(log);
    this.set('time_logs', logs);
  },

  // Contracts
  getContract(orderId: string): Contract | null {
    const contracts = this.get('contracts') || [];
    return contracts.find((c: Contract) => c.orderId === orderId) || null;
  },
  saveContract(contract: Contract) {
    const contracts = this.get('contracts') || [];
    const idx = contracts.findIndex((c: Contract) => c.id === contract.id);
    if (idx > -1) contracts[idx] = contract;
    else contracts.unshift(contract);
    this.set('contracts', contracts);
  },

  // Community Forum
  getForumPosts(): ForumPost[] { return this.get('forum_posts') || []; },
  addForumPost(post: ForumPost) {
    const posts = this.getForumPosts();
    posts.unshift(post);
    this.set('forum_posts', posts);
  },

  // Referral System
  async applyReferral(userId: string, code: string) {
    const users = this.getAllUsers();
    const referrer = users.find(u => u.referralCode === code);
    if (referrer && referrer.id !== userId) {
      await this.addTransaction(referrer.id, 500, 'credit', `Referral reward for inviting a new member`);
      await this.addTransaction(userId, 200, 'credit', `Referral bonus for joining via ${referrer.name}`);
      return true;
    }
    return false;
  },

  async syncCurrentUser(userId: string): Promise<User | null> {
    const localUser = this.getCurrentUser();
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error || !profile) {
        if (localUser && localUser.id === userId) return localUser;
        return null;
      }

      const user = this.mapProfileToUser(profile);
      this.setCurrentUser(user);
      this.trackUserInList(user);
      return user;
    } catch (err) {
      return localUser;
    }
  },

  trackUserInList(user: User) {
    const list = this.get('users_list') || [];
    const idx = list.findIndex((u: any) => u.id === user.id);
    if (idx > -1) list[idx] = { ...list[idx], ...user };
    else list.push(user);
    this.set('users_list', list);
  },

  getAllUsers(): User[] {
    return this.get('users_list') || [];
  },

  async updateUser(user: User) {
    this.setCurrentUser(user);
    this.trackUserInList(user);
    
    const payload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      avatar: user.avatar,
      wallet_balance: user.walletBalance,
      is_identity_verified: user.isIdentityVerified,
      bio: user.bio,
      joined_date: user.joinedDate,
      rating: user.rating,
      total_earnings: user.totalEarnings,
      jobs_completed: user.jobsCompleted,
      skills: user.skills,
      reviews: user.reviews,
      portfolio: user.portfolio,
      endorsements: user.endorsements
    };

    try {
      await supabase.from('profiles').upsert(payload);
    } catch (err) {
      console.warn("Cloud update failed.");
    }
  },

  getCurrentUser(): User | null { return this.get('current_user'); },
  setCurrentUser(user: User | null) { this.set('current_user', user); },

  getServices(): ServiceListing[] { return this.get('services') || []; },
  saveService(service: ServiceListing) {
    const services = this.getServices();
    const idx = services.findIndex(s => s.id === service.id);
    if (idx > -1) services[idx] = service;
    else services.unshift(service);
    this.set('services', services);
  },

  getJobs(): JobPost[] { return this.get('jobs') || []; },
  saveJob(job: JobPost) {
    const jobs = this.getJobs();
    const idx = jobs.findIndex(j => j.id === job.id);
    if (idx > -1) jobs[idx] = job;
    else jobs.unshift(job);
    this.set('jobs', jobs);
  },

  getOrders(): Order[] { return this.get('orders') || []; },

  async createOrder(clientId: string, freelancerId: string, amount: number, serviceId?: string): Promise<Order> {
    const orders = this.getOrders();
    const newOrder: Order = {
      id: 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      freelancerId, clientId, serviceId, amount,
      commission: amount * 0.05,
      status: OrderStatus.ACTIVE,
      createdAt: Date.now(),
      escrowReleased: false
    };
    orders.unshift(newOrder);
    this.set('orders', orders);
    
    // Create Default Contract
    const newContract: Contract = {
      id: 'CON-' + Date.now(),
      orderId: newOrder.id,
      terms: `This contract governs the delivery of services for Order ${newOrder.id}. 
      1. Deliverables as per service/job description.
      2. Payment released upon client approval.
      3. Intellectual property transfers to client upon full payment.`,
      signedByClient: false,
      signedByFreelancer: false
    };
    this.saveContract(newContract);

    await this.addTransaction(clientId, amount, 'debit', `Escrow payment for Order ${newOrder.id}`);
    this.createNotification(freelancerId, 'New Order Received', `Order #${newOrder.id} for ₹${amount} has been secured in Escrow.`, 'order');
    return newOrder;
  },

  async deliverOrder(orderId: string, note: string) {
    const orders = this.getOrders();
    const order = orders.find(o => o.id === orderId);
    if (order) {
      order.status = OrderStatus.DELIVERED;
      order.deliveryNote = note;
      this.set('orders', orders);
      this.createNotification(order.clientId, 'Order Delivered', `The professional has submitted work for #${orderId}. Please review and release funds.`, 'order');
    }
  },

  async initiateDispute(orderId: string, reason: string) {
    const orders = this.getOrders();
    const order = orders.find(o => o.id === orderId);
    if (order) {
      order.status = OrderStatus.DISPUTED;
      order.disputeReason = reason;
      this.set('orders', orders);
      this.createNotification(MASTER_ADMIN_ID, 'Dispute Initiated', `Order #${orderId} has been flagged for arbitration.`, 'system');
      this.createNotification(order.freelancerId, 'Order Disputed', `The client has flagged Order #${orderId}. Admin arbitration initiated.`, 'system');
    }
  },

  async resolveDispute(orderId: string, decision: 'refund' | 'release') {
    const orders = this.getOrders();
    const order = orders.find(o => o.id === orderId);
    if (order && order.status === OrderStatus.DISPUTED) {
      if (decision === 'release') {
        await this.releaseEscrow(orderId);
      } else {
        order.status = OrderStatus.CANCELLED;
        order.escrowReleased = true; // Mark as closed
        this.set('orders', orders);
        await this.addTransaction(order.clientId, order.amount, 'credit', `Refund for Disputed Order ${orderId}`);
        this.createNotification(order.clientId, 'Refund Processed', `Admin has refunded ₹${order.amount} for Order #${orderId}.`, 'payment');
        this.createNotification(order.freelancerId, 'Dispute Resolved', `Order #${orderId} was cancelled by Admin arbitration.`, 'system');
      }
    }
  },

  async releaseEscrow(orderId: string) {
    const orders = this.getOrders();
    const order = orders.find(o => o.id === orderId);
    if (order && !order.escrowReleased) {
      order.status = OrderStatus.COMPLETED;
      order.escrowReleased = true;
      this.set('orders', orders);
      
      const netAmount = order.amount - order.commission;
      await this.addTransaction(order.freelancerId, netAmount, 'credit', `Earnings from Order ${orderId}`);
      this.createNotification(order.freelancerId, 'Escrow Released', `₹${netAmount} has been credited to your wallet.`, 'payment');
    }
  },

  async addTransaction(userId: string, amount: number, type: 'credit' | 'debit', description: string) {
    const user = await this.getUser(userId);
    if (user) {
      user.walletBalance = type === 'credit' ? (user.walletBalance + amount) : (user.walletBalance - amount);
      if (type === 'credit' && (description.includes('Earnings') || description.includes('escrow') || description.includes('Escrow'))) {
        user.totalEarnings += amount;
        user.jobsCompleted += 1;
      }
      await this.updateUser(user);

      const transactions = this.get('transactions') || [];
      transactions.unshift({
        id: 'TX-' + Date.now(),
        userId, amount, type, description, timestamp: Date.now()
      });
      this.set('transactions', transactions);
    }
  },

  getTransactions(userId: string): Transaction[] {
    const tx = this.get('transactions') || [];
    return tx.filter((t: any) => t.userId === userId);
  },

  async getUser(id: string): Promise<User | null> {
    const list = this.getAllUsers();
    return list.find(u => u.id === id) || this.getCurrentUser();
  },

  getNotifications(userId: string): Notification[] {
    const notifications = this.get('notifications') || [];
    return notifications.filter((n: Notification) => n.userId === userId);
  },

  createNotification(userId: string, title: string, message: string, type: Notification['type']) {
    const notifications = this.get('notifications') || [];
    const newNotification: Notification = {
      id: 'n-' + Date.now(), userId, title, message, type, read: false, timestamp: Date.now()
    };
    notifications.unshift(newNotification);
    this.set('notifications', notifications);
  },

  markAllNotificationsRead(userId: string) {
    const notifications = this.get('notifications') || [];
    const updated = notifications.map((n: Notification) => 
      n.userId === userId ? { ...n, read: true } : n
    );
    this.set('notifications', updated);
  },

  async saveUserReview(targetId: string, review: Review) {
    const user = await this.getUser(targetId);
    if (user) {
      if (!user.reviews) user.reviews = [];
      user.reviews.unshift(review);
      const total = user.reviews.reduce((acc, r) => acc + r.rating, 0);
      user.rating = Number((total / user.reviews.length).toFixed(1));
      
      // Handle endorsements
      if (review.endorsedSkills && review.endorsedSkills.length > 0) {
        if (!user.endorsements) user.endorsements = [];
        review.endorsedSkills.forEach(skill => {
          user.endorsements!.push({
            skill,
            endorserName: review.reviewerName,
            endorserId: review.reviewerId
          });
        });
      }

      await this.updateUser(user);
    }
  },

  async deleteUserReview(targetId: string, reviewId: string) {
    const user = await this.getUser(targetId);
    if (user && user.reviews) {
      user.reviews = user.reviews.filter(r => r.id !== reviewId);
      const total = user.reviews.reduce((acc, r) => acc + r.rating, 0);
      user.rating = user.reviews.length > 0 ? Number((total / user.reviews.length).toFixed(1)) : 5.0;
      await this.updateUser(user);
    }
  },

  getStats() {
    const orders = this.getOrders();
    const users = this.getAllUsers();
    const totalCommissions = orders.reduce((acc: number, o: Order) => acc + (o.escrowReleased ? o.commission : 0), 0);
    
    return {
      totalUsers: users.length || 1,
      revenue: totalCommissions,
      successRate: 100,
      pendingVerifications: users.filter(u => !u.isIdentityVerified).length,
      activeOrdersCount: orders.filter((o: Order) => o.status === OrderStatus.ACTIVE || o.status === OrderStatus.DELIVERED).length,
      disputedOrdersCount: orders.filter((o: Order) => o.status === OrderStatus.DISPUTED).length,
      recentTransactions: this.get('transactions')?.slice(0, 10) || []
    };
  }
};
