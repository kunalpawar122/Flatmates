import { calculateMatchAnalysis } from './matchingService';
import { createInitialDevDatabase, type DevDatabaseState } from './devSeedData';
import { ADMIN_EMAILS } from './firebaseConfig';
import { generateAvatarDataUri } from '../utils/avatar';
import type {
  ChatMessage,
  FlatmateCandidate,
  MatchRecord,
  MeetChecklistState,
  PaymentRecord,
  ReportRecord,
  SubscriptionInfo,
  SwipeAction,
  UserPreferences,
  UserProfile,
  VerificationDocType,
  VerificationRequest,
  VerificationStatus,
} from '../types';

const DB_STORAGE_KEY = 'roommate_dev_db_v1';
const SESSION_STORAGE_KEY = 'roommate_dev_session_uid_v1';
const CHANNEL_NAME = 'roommate_dev_sync_channel';

type Listener = () => void;
const listeners = new Set<Listener>();
let channel: BroadcastChannel | null = null;

if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = () => {
    listeners.forEach((cb) => cb());
  };
}

function readDb(): DevDatabaseState {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DevDatabaseState;
    }
  } catch {
    // ignore corrupted storage and reinitialize
  }
  const initial = createInitialDevDatabase();
  // Ensure seeded match score is computed by the real matching algorithm
  const u1 = initial.users['dev_meera'];
  const p1 = initial.preferences['dev_meera'];
  const u2 = initial.users['dev_user_demo'];
  const p2 = initial.preferences['dev_user_demo'];
  if (u1 && p1 && u2 && p2 && initial.matches[0]) {
    const analysis = calculateMatchAnalysis(u1, p1, { user: u2, preferences: p2 });
    initial.matches[0].compatibilityScore = analysis.percentage;
    initial.matches[0].vibeTag = analysis.vibeTag;
  }
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function writeDb(db: DevDatabaseState): void {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  listeners.forEach((cb) => cb());
  channel?.postMessage({ type: 'db_updated', at: Date.now() });
}

export function subscribeDevDb(cb: Listener): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === DB_STORAGE_KEY || e.key === SESSION_STORAGE_KEY) {
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function resetDevDatabase(): void {
  localStorage.removeItem(DB_STORAGE_KEY);
  readDb();
  listeners.forEach((cb) => cb());
  channel?.postMessage({ type: 'db_reset', at: Date.now() });
}

export function getDevCurrentUid(): string | null {
  return localStorage.getItem(SESSION_STORAGE_KEY);
}

function setDevCurrentUid(uid: string | null): void {
  if (uid) {
    localStorage.setItem(SESSION_STORAGE_KEY, uid);
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
  listeners.forEach((cb) => cb());
}

export const devDataService = {
  async signUp(email: string, password: string, name: string): Promise<UserProfile> {
    const db = readDb();
    const normEmail = email.trim().toLowerCase();
    const existing = Object.values(db.users).find((u) => u.email.toLowerCase() === normEmail);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const id = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const isAdmin = ADMIN_EMAILS.includes(normEmail);
    const newUser: UserProfile = {
      id,
      email: normEmail,
      emailVerified: false,
      role: isAdmin ? 'admin' : 'user',
      name: name.trim(),
      profileImage: generateAvatarDataUri(name.trim()),
      age: 23,
      gender: 'Prefer not to say',
      occupation: '',
      organization: '',
      bio: '',
      onboardingComplete: false,
      isActive: true,
      verificationStatus: 'unverified',
      privacySettings: {
        showOnlineStatus: true,
        showExactBudget: true,
        discoverable: true,
      },
      onlineAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.passwords[normEmail] = password;
    db.users[id] = newUser;
    writeDb(db);
    setDevCurrentUid(id);
    return newUser;
  },

  async signIn(email: string, password: string): Promise<UserProfile> {
    const db = readDb();
    const normEmail = email.trim().toLowerCase();
    const user = Object.values(db.users).find((u) => u.email.toLowerCase() === normEmail);
    if (!user || db.passwords[normEmail] !== password) {
      throw new Error('Invalid email or password.');
    }
    if (user.isSuspended) {
      throw new Error('This account has been suspended by moderation.');
    }
    user.onlineAt = new Date().toISOString();
    db.users[user.id] = user;
    writeDb(db);
    setDevCurrentUid(user.id);
    return user;
  },

  async signInWithDevQuickAccount(email: string): Promise<UserProfile> {
    const db = readDb();
    const normEmail = email.trim().toLowerCase();
    const user = Object.values(db.users).find((u) => u.email.toLowerCase() === normEmail);
    if (!user) {
      throw new Error('Development test account not found.');
    }
    user.onlineAt = new Date().toISOString();
    db.users[user.id] = user;
    writeDb(db);
    setDevCurrentUid(user.id);
    return user;
  },

  async signInWithGoogle(): Promise<UserProfile> {
    throw new Error(
      'Google OAuth requires Firebase Authentication credentials. Add VITE_FIREBASE_* env vars or use Email / Dev Quick Login in Development Mode.'
    );
  },

  async signOut(): Promise<void> {
    setDevCurrentUid(null);
  },

  async sendPasswordReset(email: string): Promise<void> {
    const db = readDb();
    const normEmail = email.trim().toLowerCase();
    const exists = Object.values(db.users).some((u) => u.email.toLowerCase() === normEmail);
    if (!exists) {
      throw new Error('No account found with that email address.');
    }
    // Simulated reset confirmation in Development Mode
  },

  async markEmailVerified(uid: string): Promise<UserProfile> {
    const db = readDb();
    const user = db.users[uid];
    if (!user) throw new Error('User not found.');
    user.emailVerified = true;
    user.updatedAt = new Date().toISOString();
    db.users[uid] = user;
    writeDb(db);
    return user;
  },

  async getUserProfile(uid: string): Promise<UserProfile | null> {
    const db = readDb();
    return db.users[uid] || null;
  },

  async saveUserProfile(uid: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    const db = readDb();
    const current = db.users[uid];
    if (!current) throw new Error('User profile not found.');
    const updated: UserProfile = {
      ...current,
      ...patch,
      id: uid,
      updatedAt: new Date().toISOString(),
    };
    db.users[uid] = updated;
    writeDb(db);
    return updated;
  },

  async getUserPreferences(uid: string): Promise<UserPreferences | null> {
    const db = readDb();
    return db.preferences[uid] || null;
  },

  async saveUserPreferences(uid: string, prefs: UserPreferences): Promise<UserPreferences> {
    const db = readDb();
    const updated: UserPreferences = {
      ...prefs,
      userId: uid,
      updatedAt: new Date().toISOString(),
    };
    db.preferences[uid] = updated;
    writeDb(db);
    return updated;
  },

  async uploadProfilePhoto(_uid: string, file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read image file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  },

  async listDiscoverableCandidates(currentUid: string): Promise<FlatmateCandidate[]> {
    const db = readDb();
    const blockedIds = new Set(
      db.blocks
        .filter((b) => b.blockerId === currentUid || b.blockedUserId === currentUid)
        .map((b) => (b.blockerId === currentUid ? b.blockedUserId : b.blockerId))
    );

    const results: FlatmateCandidate[] = [];
    for (const user of Object.values(db.users)) {
      if (user.id === currentUid) continue;
      if (!user.onboardingComplete || !user.isActive || user.isSuspended) continue;
      if (!user.privacySettings.discoverable) continue;
      if (blockedIds.has(user.id)) continue;
      const prefs = db.preferences[user.id];
      if (!prefs) continue;
      results.push({ user, preferences: prefs });
    }
    return results;
  },

  async getUserSwipes(uid: string): Promise<SwipeAction[]> {
    const db = readDb();
    return db.swipes.filter((s) => s.senderId === uid);
  },

  async recordSwipe(
    senderId: string,
    receiverId: string,
    action: 'like' | 'pass'
  ): Promise<{ matched: boolean; match?: MatchRecord }> {
    const db = readDb();
    const nowIso = new Date().toISOString();

    // Upsert swipe
    const existingIdx = db.swipes.findIndex(
      (s) => s.senderId === senderId && s.receiverId === receiverId
    );
    const swipe: SwipeAction = {
      id: existingIdx >= 0 ? db.swipes[existingIdx].id : `sw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId,
      receiverId,
      action,
      createdAt: nowIso,
    };
    if (existingIdx >= 0) {
      db.swipes[existingIdx] = swipe;
    } else {
      db.swipes.push(swipe);
    }

    if (action === 'like') {
      const reciprocal = db.swipes.find(
        (s) => s.senderId === receiverId && s.receiverId === senderId && s.action === 'like'
      );
      if (reciprocal) {
        const sortedIds = [senderId, receiverId].sort();
        const matchId = `match_${sortedIds[0]}_${sortedIds[1]}`;
        let existingMatch = db.matches.find((m) => m.id === matchId);
        if (!existingMatch) {
          const u1 = db.users[senderId];
          const p1 = db.preferences[senderId];
          const u2 = db.users[receiverId];
          const p2 = db.preferences[receiverId];
          let score = 75;
          let vibeTag = 'Good Match';
          if (u1 && p1 && u2 && p2) {
            const analysis = calculateMatchAnalysis(u1, p1, { user: u2, preferences: p2 });
            score = analysis.percentage;
            vibeTag = analysis.vibeTag;
          }
          existingMatch = {
            id: matchId,
            userOneId: sortedIds[0],
            userTwoId: sortedIds[1],
            participants: sortedIds,
            compatibilityScore: score,
            vibeTag,
            createdAt: nowIso,
          };
          db.matches.unshift(existingMatch);
        }
        writeDb(db);
        return { matched: true, match: existingMatch };
      }
    }

    writeDb(db);
    return { matched: false };
  },

  async getShortlistedIds(uid: string): Promise<string[]> {
    const db = readDb();
    return db.shortlists.filter((s) => s.userId === uid).map((s) => s.targetUserId);
  },

  async toggleShortlist(uid: string, targetUserId: string): Promise<boolean> {
    const db = readDb();
    const idx = db.shortlists.findIndex((s) => s.userId === uid && s.targetUserId === targetUserId);
    if (idx >= 0) {
      db.shortlists.splice(idx, 1);
      writeDb(db);
      return false;
    }
    db.shortlists.push({
      id: `sh_${Date.now()}`,
      userId: uid,
      targetUserId,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return true;
  },

  async getUserMatches(uid: string): Promise<MatchRecord[]> {
    const db = readDb();
    const blocked = new Set(
      db.blocks
        .filter((b) => b.blockerId === uid || b.blockedUserId === uid)
        .map((b) => (b.blockerId === uid ? b.blockedUserId : b.blockerId))
    );
    return db.matches
      .filter((m) => m.participants.includes(uid))
      .filter((m) => {
        const other = m.participants.find((p) => p !== uid);
        return other ? !blocked.has(other) : false;
      })
      .sort((a, b) => {
        const tA = new Date(a.lastMessageAt || a.createdAt).getTime();
        const tB = new Date(b.lastMessageAt || b.createdAt).getTime();
        return tB - tA;
      });
  },

  async getMatchMessages(matchId: string): Promise<ChatMessage[]> {
    const db = readDb();
    return db.messages
      .filter((m) => m.matchId === matchId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async sendMessage(matchId: string, senderId: string, text: string): Promise<ChatMessage> {
    const db = readDb();
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Message cannot be empty.');
    const nowIso = new Date().toISOString();
    const msg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      matchId,
      senderId,
      text: trimmed,
      readBy: [senderId],
      createdAt: nowIso,
    };
    db.messages.push(msg);
    const matchIdx = db.matches.findIndex((m) => m.id === matchId);
    if (matchIdx >= 0) {
      db.matches[matchIdx] = {
        ...db.matches[matchIdx],
        lastMessageText: trimmed,
        lastMessageAt: nowIso,
      };
    }
    writeDb(db);
    return msg;
  },

  async markMatchMessagesRead(matchId: string, uid: string): Promise<void> {
    const db = readDb();
    let changed = false;
    db.messages = db.messages.map((m) => {
      if (m.matchId === matchId && !m.readBy.includes(uid)) {
        changed = true;
        return { ...m, readBy: [...m.readBy, uid] };
      }
      return m;
    });
    if (changed) writeDb(db);
  },

  async getUnreadCounts(uid: string): Promise<Record<string, number>> {
    const db = readDb();
    const counts: Record<string, number> = {};
    for (const msg of db.messages) {
      if (msg.senderId !== uid && !msg.readBy.includes(uid)) {
        counts[msg.matchId] = (counts[msg.matchId] || 0) + 1;
      }
    }
    return counts;
  },

  async submitVerification(
    uid: string,
    docType: VerificationDocType,
    docReference: string,
    previewUrl?: string
  ): Promise<VerificationRequest> {
    const db = readDb();
    const user = db.users[uid];
    if (!user) throw new Error('User not found.');
    const nowIso = new Date().toISOString();
    const req: VerificationRequest = {
      id: `ver_${Date.now()}`,
      userId: uid,
      userName: user.name,
      userEmail: user.email,
      documentType: docType,
      documentReference: docReference.trim(),
      documentPreviewUrl: previewUrl,
      status: 'pending',
      submittedAt: nowIso,
    };
    // Remove older pending/rejected requests for clean latest state
    db.verifications = [req, ...db.verifications.filter((v) => v.userId !== uid)];
    db.users[uid] = {
      ...user,
      verificationStatus: 'pending',
      updatedAt: nowIso,
    };
    writeDb(db);
    return req;
  },

  async getUserVerification(uid: string): Promise<VerificationRequest | null> {
    const db = readDb();
    return db.verifications.find((v) => v.userId === uid) || null;
  },

  async reportUser(
    reporterId: string,
    reportedUserId: string,
    reason: string,
    details: string
  ): Promise<ReportRecord> {
    const db = readDb();
    const reporter = db.users[reporterId];
    const reported = db.users[reportedUserId];
    const report: ReportRecord = {
      id: `rep_${Date.now()}`,
      reporterId,
      reporterName: reporter?.name || 'User',
      reportedUserId,
      reportedUserName: reported?.name || 'User',
      reason,
      details: details.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(report);
    writeDb(db);
    return report;
  },

  async blockUser(blockerId: string, blockedUserId: string): Promise<void> {
    const db = readDb();
    const exists = db.blocks.some(
      (b) => b.blockerId === blockerId && b.blockedUserId === blockedUserId
    );
    if (!exists) {
      db.blocks.push({
        id: `blk_${Date.now()}`,
        blockerId,
        blockedUserId,
        createdAt: new Date().toISOString(),
      });
      writeDb(db);
    }
  },

  async unblockUser(blockerId: string, blockedUserId: string): Promise<void> {
    const db = readDb();
    db.blocks = db.blocks.filter(
      (b) => !(b.blockerId === blockerId && b.blockedUserId === blockedUserId)
    );
    writeDb(db);
  },

  async getBlockedUserIds(uid: string): Promise<string[]> {
    const db = readDb();
    return db.blocks.filter((b) => b.blockerId === uid).map((b) => b.blockedUserId);
  },

  async getMeetChecklist(matchId: string, uid: string): Promise<MeetChecklistState> {
    const db = readDb();
    const key = `${matchId}_${uid}`;
    return (
      db.meetChecklists[key] || {
        matchId,
        userId: uid,
        metInPublic: false,
        discussedRentAndDeposit: false,
        visitedProperty: false,
        discussedResponsibilities: false,
        confirmedAgreement: false,
        updatedAt: new Date().toISOString(),
      }
    );
  },

  async saveMeetChecklist(state: MeetChecklistState): Promise<void> {
    const db = readDb();
    const key = `${state.matchId}_${state.userId}`;
    db.meetChecklists[key] = { ...state, updatedAt: new Date().toISOString() };
    writeDb(db);
  },

  async deleteAccount(uid: string): Promise<void> {
    const db = readDb();
    const user = db.users[uid];
    if (user) {
      delete db.passwords[user.email.toLowerCase()];
    }
    delete db.users[uid];
    delete db.preferences[uid];
    db.swipes = db.swipes.filter((s) => s.senderId !== uid && s.receiverId !== uid);
    db.shortlists = db.shortlists.filter((s) => s.userId !== uid && s.targetUserId !== uid);
    db.matches = db.matches.filter((m) => !m.participants.includes(uid));
    db.verifications = db.verifications.filter((v) => v.userId !== uid);
    db.blocks = db.blocks.filter((b) => b.blockerId !== uid && b.blockedUserId !== uid);
    writeDb(db);
    setDevCurrentUid(null);
  },

  // Admin methods
  async getAdminSnapshot() {
    const db = readDb();
    const users = Object.values(db.users);
    return {
      totalUsers: users.length,
      activeProfiles: users.filter((u) => u.onboardingComplete && u.isActive && !u.isSuspended).length,
      totalMatches: db.matches.length,
      pendingVerifications: db.verifications.filter((v) => v.status === 'pending').length,
      pendingReports: db.reports.filter((r) => r.status === 'pending').length,
      users,
      verifications: db.verifications,
      reports: db.reports,
    };
  },

  async reviewVerification(
    verificationId: string,
    decision: Extract<VerificationStatus, 'verified' | 'rejected'>,
    notes?: string
  ): Promise<void> {
    const db = readDb();
    const idx = db.verifications.findIndex((v) => v.id === verificationId);
    if (idx < 0) throw new Error('Verification request not found.');
    const nowIso = new Date().toISOString();
    const req = db.verifications[idx];
    db.verifications[idx] = {
      ...req,
      status: decision,
      reviewerNotes: notes,
      reviewedAt: nowIso,
    };
    if (db.users[req.userId]) {
      db.users[req.userId] = {
        ...db.users[req.userId],
        verificationStatus: decision,
        updatedAt: nowIso,
      };
    }
    writeDb(db);
  },

  async updateReportStatus(
    reportId: string,
    status: ReportRecord['status']
  ): Promise<void> {
    const db = readDb();
    const idx = db.reports.findIndex((r) => r.id === reportId);
    if (idx < 0) throw new Error('Report not found.');
    db.reports[idx] = {
      ...db.reports[idx],
      status,
      reviewedAt: new Date().toISOString(),
    };
    writeDb(db);
  },

  async toggleUserSuspension(uid: string): Promise<void> {
    const db = readDb();
    const user = db.users[uid];
    if (!user) throw new Error('User not found.');
    db.users[uid] = {
      ...user,
      isSuspended: !user.isSuspended,
      isActive: user.isSuspended ? true : false,
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);
  },

  async activateProSubscription(
    uid: string,
    subscription: SubscriptionInfo,
    payment: PaymentRecord
  ): Promise<UserProfile> {
    const db = readDb();
    const user = db.users[uid];
    if (!user) throw new Error('User not found.');
    const updated: UserProfile = {
      ...user,
      subscription,
      updatedAt: new Date().toISOString(),
    };
    db.users[uid] = updated;
    db.payments = [payment, ...(db.payments || [])];
    writeDb(db);
    return updated;
  },

  async getUserPayments(uid: string): Promise<PaymentRecord[]> {
    const db = readDb();
    return (db.payments || []).filter((p) => p.userId === uid);
  },
};
