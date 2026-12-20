import { isFirebaseConfigured } from './firebaseConfig';
import { devDataService, subscribeDevDb } from './devDataService';
import { firebaseService } from './firebaseService';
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

export const dataService = {
  isDevMode: !isFirebaseConfigured,

  async signUp(email: string, password: string, name: string): Promise<UserProfile> {
    return isFirebaseConfigured
      ? firebaseService.signUp(email, password, name)
      : devDataService.signUp(email, password, name);
  },

  async signIn(email: string, password: string): Promise<UserProfile> {
    return isFirebaseConfigured
      ? firebaseService.signIn(email, password)
      : devDataService.signIn(email, password);
  },

  async signInWithGoogle(): Promise<UserProfile> {
    return isFirebaseConfigured
      ? firebaseService.signInWithGoogle()
      : devDataService.signInWithGoogle();
  },

  async signInWithDevQuickAccount(email: string): Promise<UserProfile> {
    if (isFirebaseConfigured) {
      throw new Error('Quick dev login is disabled in production Firebase mode.');
    }
    return devDataService.signInWithDevQuickAccount(email);
  },

  async signOut(): Promise<void> {
    return isFirebaseConfigured ? firebaseService.signOut() : devDataService.signOut();
  },

  async sendPasswordReset(email: string): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.sendPasswordReset(email)
      : devDataService.sendPasswordReset(email);
  },

  async resendVerificationEmail(uid?: string): Promise<void> {
    if (isFirebaseConfigured) {
      return firebaseService.resendVerificationEmail();
    }
    if (uid) {
      await devDataService.markEmailVerified(uid);
    }
  },

  async getUserProfile(uid: string): Promise<UserProfile | null> {
    return isFirebaseConfigured
      ? firebaseService.getUserProfile(uid)
      : devDataService.getUserProfile(uid);
  },

  async saveUserProfile(uid: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    return isFirebaseConfigured
      ? firebaseService.saveUserProfile(uid, patch)
      : devDataService.saveUserProfile(uid, patch);
  },

  async getUserPreferences(uid: string): Promise<UserPreferences | null> {
    return isFirebaseConfigured
      ? firebaseService.getUserPreferences(uid)
      : devDataService.getUserPreferences(uid);
  },

  async saveUserPreferences(uid: string, prefs: UserPreferences): Promise<UserPreferences> {
    return isFirebaseConfigured
      ? firebaseService.saveUserPreferences(uid, prefs)
      : devDataService.saveUserPreferences(uid, prefs);
  },

  async uploadProfilePhoto(uid: string, file: File): Promise<string> {
    return isFirebaseConfigured
      ? firebaseService.uploadProfilePhoto(uid, file)
      : devDataService.uploadProfilePhoto(uid, file);
  },

  async listDiscoverableCandidates(currentUid: string): Promise<FlatmateCandidate[]> {
    return isFirebaseConfigured
      ? firebaseService.listDiscoverableCandidates(currentUid)
      : devDataService.listDiscoverableCandidates(currentUid);
  },

  async getUserSwipes(uid: string): Promise<SwipeAction[]> {
    return isFirebaseConfigured
      ? firebaseService.getUserSwipes(uid)
      : devDataService.getUserSwipes(uid);
  },

  async recordSwipe(
    senderId: string,
    receiverId: string,
    action: 'like' | 'pass'
  ): Promise<{ matched: boolean; match?: MatchRecord }> {
    return isFirebaseConfigured
      ? firebaseService.recordSwipe(senderId, receiverId, action)
      : devDataService.recordSwipe(senderId, receiverId, action);
  },

  async getShortlistedIds(uid: string): Promise<string[]> {
    return isFirebaseConfigured
      ? firebaseService.getShortlistedIds(uid)
      : devDataService.getShortlistedIds(uid);
  },

  async toggleShortlist(uid: string, targetUserId: string): Promise<boolean> {
    return isFirebaseConfigured
      ? firebaseService.toggleShortlist(uid, targetUserId)
      : devDataService.toggleShortlist(uid, targetUserId);
  },

  subscribeMatches(uid: string, cb: (matches: MatchRecord[]) => void): () => void {
    if (isFirebaseConfigured) {
      return firebaseService.subscribeMatches(uid, cb);
    }
    const emit = () => {
      devDataService.getUserMatches(uid).then(cb);
    };
    emit();
    return subscribeDevDb(emit);
  },

  subscribeMessages(matchId: string, cb: (messages: ChatMessage[]) => void): () => void {
    if (isFirebaseConfigured) {
      return firebaseService.subscribeMessages(matchId, cb);
    }
    const emit = () => {
      devDataService.getMatchMessages(matchId).then(cb);
    };
    emit();
    return subscribeDevDb(emit);
  },

  async sendMessage(matchId: string, senderId: string, text: string): Promise<ChatMessage> {
    return isFirebaseConfigured
      ? firebaseService.sendMessage(matchId, senderId, text)
      : devDataService.sendMessage(matchId, senderId, text);
  },

  async markMatchMessagesRead(matchId: string, uid: string): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.markMatchMessagesRead(matchId, uid)
      : devDataService.markMatchMessagesRead(matchId, uid);
  },

  async getUnreadCounts(uid: string): Promise<Record<string, number>> {
    return isFirebaseConfigured
      ? firebaseService.getUnreadCounts(uid)
      : devDataService.getUnreadCounts(uid);
  },

  async submitVerification(
    uid: string,
    docType: VerificationDocType,
    docReference: string,
    file?: File
  ): Promise<VerificationRequest> {
    if (isFirebaseConfigured) {
      return firebaseService.submitVerification(uid, docType, docReference, file);
    }
    let previewUrl: string | undefined;
    if (file) {
      previewUrl = await devDataService.uploadProfilePhoto(uid, file);
    }
    return devDataService.submitVerification(uid, docType, docReference, previewUrl);
  },

  async getUserVerification(uid: string): Promise<VerificationRequest | null> {
    return isFirebaseConfigured
      ? firebaseService.getUserVerification(uid)
      : devDataService.getUserVerification(uid);
  },

  async reportUser(
    reporterId: string,
    reportedUserId: string,
    reason: string,
    details: string
  ): Promise<ReportRecord> {
    return isFirebaseConfigured
      ? firebaseService.reportUser(reporterId, reportedUserId, reason, details)
      : devDataService.reportUser(reporterId, reportedUserId, reason, details);
  },

  async blockUser(blockerId: string, blockedUserId: string): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.blockUser(blockerId, blockedUserId)
      : devDataService.blockUser(blockerId, blockedUserId);
  },

  async unblockUser(blockerId: string, blockedUserId: string): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.unblockUser(blockerId, blockedUserId)
      : devDataService.unblockUser(blockerId, blockedUserId);
  },

  async getBlockedUserIds(uid: string): Promise<string[]> {
    return isFirebaseConfigured
      ? firebaseService.getBlockedUserIds(uid)
      : devDataService.getBlockedUserIds(uid);
  },

  async getMeetChecklist(matchId: string, uid: string): Promise<MeetChecklistState> {
    return isFirebaseConfigured
      ? firebaseService.getMeetChecklist(matchId, uid)
      : devDataService.getMeetChecklist(matchId, uid);
  },

  async saveMeetChecklist(state: MeetChecklistState): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.saveMeetChecklist(state)
      : devDataService.saveMeetChecklist(state);
  },

  async deleteAccount(uid: string): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.deleteAccount(uid)
      : devDataService.deleteAccount(uid);
  },

  async getAdminSnapshot() {
    return isFirebaseConfigured
      ? firebaseService.getAdminSnapshot()
      : devDataService.getAdminSnapshot();
  },

  async reviewVerification(
    verificationId: string,
    decision: Extract<VerificationStatus, 'verified' | 'rejected'>,
    notes?: string
  ): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.reviewVerification(verificationId, decision, notes)
      : devDataService.reviewVerification(verificationId, decision, notes);
  },

  async updateReportStatus(reportId: string, status: ReportRecord['status']): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.updateReportStatus(reportId, status)
      : devDataService.updateReportStatus(reportId, status);
  },

  async toggleUserSuspension(uid: string): Promise<void> {
    return isFirebaseConfigured
      ? firebaseService.toggleUserSuspension(uid)
      : devDataService.toggleUserSuspension(uid);
  },

  async activateProSubscription(
    uid: string,
    subscription: SubscriptionInfo,
    payment: PaymentRecord
  ): Promise<UserProfile> {
    return isFirebaseConfigured
      ? firebaseService.activateProSubscription(uid, subscription, payment)
      : devDataService.activateProSubscription(uid, subscription, payment);
  },

  async getUserPayments(uid: string): Promise<PaymentRecord[]> {
    return isFirebaseConfigured
      ? firebaseService.getUserPayments(uid)
      : devDataService.getUserPayments(uid);
  },
};
