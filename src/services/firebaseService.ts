import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { ADMIN_EMAILS, auth, db, storage } from './firebaseConfig';
import { calculateMatchAnalysis } from './matchingService';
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

function compressImageToDataUrl(file: File, maxDim = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result : '');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function assertFirebase() {
  if (!auth || !db || !storage) {
    throw new Error('Firebase is not configured.');
  }
  return { auth, db, storage };
}

export const firebaseService = {
  async signUp(email: string, password: string, name: string): Promise<UserProfile> {
    const { auth: fbAuth, db: fbDb } = assertFirebase();
    const normEmail = email.trim().toLowerCase();
    const cred = await createUserWithEmailAndPassword(fbAuth, normEmail, password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await sendEmailVerification(cred.user);

    const nowIso = new Date().toISOString();
    const profile: UserProfile = {
      id: cred.user.uid,
      email: normEmail,
      emailVerified: cred.user.emailVerified,
      role: ADMIN_EMAILS.includes(normEmail) ? 'admin' : 'user',
      name: name.trim(),
      profileImage: cred.user.photoURL || generateAvatarDataUri(name.trim()),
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

    await setDoc(doc(fbDb, 'users', cred.user.uid), profile);
    return profile;
  },

  async signIn(email: string, password: string): Promise<UserProfile> {
    const { auth: fbAuth, db: fbDb } = assertFirebase();
    const cred = await signInWithEmailAndPassword(fbAuth, email.trim().toLowerCase(), password);
    const snap = await getDoc(doc(fbDb, 'users', cred.user.uid));
    if (!snap.exists()) {
      throw new Error('User profile missing in database.');
    }
    const profile = snap.data() as UserProfile;
    if (profile.isSuspended) {
      await fbSignOut(fbAuth);
      throw new Error('This account has been suspended.');
    }
    await updateDoc(doc(fbDb, 'users', cred.user.uid), {
      onlineAt: new Date().toISOString(),
      emailVerified: cred.user.emailVerified,
    });
    return { ...profile, emailVerified: cred.user.emailVerified };
  },

  async signInWithGoogle(): Promise<UserProfile> {
    const { auth: fbAuth, db: fbDb } = assertFirebase();
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(fbAuth, provider);
    const userRef = doc(fbDb, 'users', cred.user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      if (existing.isSuspended) {
        await fbSignOut(fbAuth);
        throw new Error('This account has been suspended.');
      }
      await updateDoc(userRef, { onlineAt: new Date().toISOString() });
      return existing;
    }

    const email = (cred.user.email || '').toLowerCase();
    const name = cred.user.displayName || 'ROOMMATE User';
    const nowIso = new Date().toISOString();
    const profile: UserProfile = {
      id: cred.user.uid,
      email,
      emailVerified: cred.user.emailVerified,
      role: ADMIN_EMAILS.includes(email) ? 'admin' : 'user',
      name,
      profileImage: cred.user.photoURL || generateAvatarDataUri(name),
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
    await setDoc(userRef, profile);
    return profile;
  },

  async signOut(): Promise<void> {
    const { auth: fbAuth } = assertFirebase();
    await fbSignOut(fbAuth);
  },

  async sendPasswordReset(email: string): Promise<void> {
    const { auth: fbAuth } = assertFirebase();
    await sendPasswordResetEmail(fbAuth, email.trim().toLowerCase());
  },

  async resendVerificationEmail(): Promise<void> {
    const { auth: fbAuth } = assertFirebase();
    if (!fbAuth.currentUser) throw new Error('Not signed in.');
    await sendEmailVerification(fbAuth.currentUser);
  },

  async getUserProfile(uid: string): Promise<UserProfile | null> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDoc(doc(fbDb, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  },

  async saveUserProfile(uid: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    const { db: fbDb } = assertFirebase();
    const refDoc = doc(fbDb, 'users', uid);
    const updated = { ...patch, id: uid, updatedAt: new Date().toISOString() };
    await setDoc(refDoc, updated, { merge: true });
    const snap = await getDoc(refDoc);
    return snap.data() as UserProfile;
  },

  async getUserPreferences(uid: string): Promise<UserPreferences | null> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDoc(doc(fbDb, 'preferences', uid));
    return snap.exists() ? (snap.data() as UserPreferences) : null;
  },

  async saveUserPreferences(uid: string, prefs: UserPreferences): Promise<UserPreferences> {
    const { db: fbDb } = assertFirebase();
    const updated: UserPreferences = {
      ...prefs,
      userId: uid,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(fbDb, 'preferences', uid), updated, { merge: true });
    return updated;
  },

  async uploadProfilePhoto(uid: string, file: File): Promise<string> {
    const { storage: fbStorage } = assertFirebase();
    try {
      const storageRef = ref(fbStorage, `profilePhotos/${uid}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      return await getDownloadURL(storageRef);
    } catch {
      // Fallback for Spark plan projects where Firebase Storage is not enabled
      return compressImageToDataUrl(file);
    }
  },

  async listDiscoverableCandidates(currentUid: string): Promise<FlatmateCandidate[]> {
    const { db: fbDb } = assertFirebase();
    const blockedIds = new Set(await this.getBlockedUserIds(currentUid));
    const usersSnap = await getDocs(
      query(collection(fbDb, 'users'), where('onboardingComplete', '==', true))
    );
    const prefsSnap = await getDocs(collection(fbDb, 'preferences'));
    const prefsMap = new Map<string, UserPreferences>();
    prefsSnap.forEach((d) => prefsMap.set(d.id, d.data() as UserPreferences));

    const results: FlatmateCandidate[] = [];
    usersSnap.forEach((d) => {
      const user = d.data() as UserProfile;
      if (user.id === currentUid || !user.isActive || user.isSuspended) return;
      if (!user.privacySettings?.discoverable) return;
      if (blockedIds.has(user.id)) return;
      const preferences = prefsMap.get(user.id);
      if (preferences) results.push({ user, preferences });
    });
    return results;
  },

  async getUserSwipes(uid: string): Promise<SwipeAction[]> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDocs(query(collection(fbDb, 'swipes'), where('senderId', '==', uid)));
    return snap.docs.map((d) => d.data() as SwipeAction);
  },

  async recordSwipe(
    senderId: string,
    receiverId: string,
    action: 'like' | 'pass'
  ): Promise<{ matched: boolean; match?: MatchRecord }> {
    const { db: fbDb } = assertFirebase();
    const nowIso = new Date().toISOString();
    const swipeId = `${senderId}_${receiverId}`;
    const swipe: SwipeAction = { id: swipeId, senderId, receiverId, action, createdAt: nowIso };
    await setDoc(doc(fbDb, 'swipes', swipeId), swipe);

    if (action === 'like') {
      const reciprocalSnap = await getDoc(doc(fbDb, 'swipes', `${receiverId}_${senderId}`));
      if (reciprocalSnap.exists() && (reciprocalSnap.data() as SwipeAction).action === 'like') {
        const sortedIds = [senderId, receiverId].sort();
        const matchId = `match_${sortedIds[0]}_${sortedIds[1]}`;
        const matchRef = doc(fbDb, 'matches', matchId);
        const existingMatch = await getDoc(matchRef);
        if (existingMatch.exists()) {
          return { matched: true, match: existingMatch.data() as MatchRecord };
        }
        const [u1, p1, u2, p2] = await Promise.all([
          this.getUserProfile(senderId),
          this.getUserPreferences(senderId),
          this.getUserProfile(receiverId),
          this.getUserPreferences(receiverId),
        ]);
        let score = 75;
        let vibeTag = 'Good Match';
        if (u1 && p1 && u2 && p2) {
          const analysis = calculateMatchAnalysis(u1, p1, { user: u2, preferences: p2 });
          score = analysis.percentage;
          vibeTag = analysis.vibeTag;
        }
        const match: MatchRecord = {
          id: matchId,
          userOneId: sortedIds[0],
          userTwoId: sortedIds[1],
          participants: sortedIds,
          compatibilityScore: score,
          vibeTag,
          createdAt: nowIso,
        };
        await setDoc(matchRef, match);
        return { matched: true, match };
      }
    }
    return { matched: false };
  },

  async getShortlistedIds(uid: string): Promise<string[]> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDocs(query(collection(fbDb, 'shortlists'), where('userId', '==', uid)));
    return snap.docs.map((d) => (d.data() as { targetUserId: string }).targetUserId);
  },

  async toggleShortlist(uid: string, targetUserId: string): Promise<boolean> {
    const { db: fbDb } = assertFirebase();
    const id = `${uid}_${targetUserId}`;
    const refDoc = doc(fbDb, 'shortlists', id);
    const snap = await getDoc(refDoc);
    if (snap.exists()) {
      await deleteDoc(refDoc);
      return false;
    }
    await setDoc(refDoc, { id, userId: uid, targetUserId, createdAt: new Date().toISOString() });
    return true;
  },

  subscribeMatches(uid: string, cb: (matches: MatchRecord[]) => void): () => void {
    const { db: fbDb } = assertFirebase();
    const q = query(collection(fbDb, 'matches'), where('participants', 'array-contains', uid));
    return onSnapshot(q, (snap) => {
      const list = snap.docs
        .map((d) => d.data() as MatchRecord)
        .sort((a, b) => {
          const tA = new Date(a.lastMessageAt || a.createdAt).getTime();
          const tB = new Date(b.lastMessageAt || b.createdAt).getTime();
          return tB - tA;
        });
      cb(list);
    });
  },

  subscribeMessages(matchId: string, cb: (messages: ChatMessage[]) => void): () => void {
    const { db: fbDb } = assertFirebase();
    const q = query(
      collection(fbDb, 'matches', matchId, 'messages'),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => d.data() as ChatMessage));
    });
  },

  async sendMessage(matchId: string, senderId: string, text: string): Promise<ChatMessage> {
    const { db: fbDb } = assertFirebase();
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Message cannot be empty.');
    const nowIso = new Date().toISOString();
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const msg: ChatMessage = {
      id,
      matchId,
      senderId,
      text: trimmed,
      readBy: [senderId],
      createdAt: nowIso,
    };
    await setDoc(doc(fbDb, 'matches', matchId, 'messages', id), msg);
    await updateDoc(doc(fbDb, 'matches', matchId), {
      lastMessageText: trimmed,
      lastMessageAt: nowIso,
    });
    return msg;
  },

  async markMatchMessagesRead(matchId: string, uid: string): Promise<void> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDocs(collection(fbDb, 'matches', matchId, 'messages'));
    await Promise.all(
      snap.docs.map(async (d) => {
        const msg = d.data() as ChatMessage;
        if (!msg.readBy.includes(uid)) {
          await updateDoc(d.ref, { readBy: [...msg.readBy, uid] });
        }
      })
    );
  },

  async getUnreadCounts(uid: string): Promise<Record<string, number>> {
    const { db: fbDb } = assertFirebase();
    const matchesSnap = await getDocs(
      query(collection(fbDb, 'matches'), where('participants', 'array-contains', uid))
    );
    const counts: Record<string, number> = {};
    await Promise.all(
      matchesSnap.docs.map(async (mDoc) => {
        const msgsSnap = await getDocs(collection(fbDb, 'matches', mDoc.id, 'messages'));
        let unread = 0;
        msgsSnap.forEach((d) => {
          const msg = d.data() as ChatMessage;
          if (msg.senderId !== uid && !msg.readBy.includes(uid)) {
            unread += 1;
          }
        });
        if (unread > 0) counts[mDoc.id] = unread;
      })
    );
    return counts;
  },

  async submitVerification(
    uid: string,
    docType: VerificationDocType,
    docReference: string,
    file?: File
  ): Promise<VerificationRequest> {
    const { db: fbDb, storage: fbStorage } = assertFirebase();
    const user = await this.getUserProfile(uid);
    if (!user) throw new Error('User not found.');
    let previewUrl: string | undefined;
    if (file) {
      try {
        const sRef = ref(fbStorage, `verifications/${uid}/${Date.now()}_${file.name}`);
        await uploadBytes(sRef, file);
        previewUrl = await getDownloadURL(sRef);
      } catch {
        // Proceed with reference ID if Firebase Storage is not enabled on Spark plan
      }
    }
    const nowIso = new Date().toISOString();
    const req: VerificationRequest = {
      id: uid,
      userId: uid,
      userName: user.name,
      userEmail: user.email,
      documentType: docType,
      documentReference: docReference.trim(),
      documentPreviewUrl: previewUrl,
      status: 'pending',
      submittedAt: nowIso,
    };
    await setDoc(doc(fbDb, 'verifications', uid), req);
    await updateDoc(doc(fbDb, 'users', uid), {
      verificationStatus: 'pending',
      updatedAt: nowIso,
    });
    return req;
  },

  async getUserVerification(uid: string): Promise<VerificationRequest | null> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDoc(doc(fbDb, 'verifications', uid));
    return snap.exists() ? (snap.data() as VerificationRequest) : null;
  },

  async reportUser(
    reporterId: string,
    reportedUserId: string,
    reason: string,
    details: string
  ): Promise<ReportRecord> {
    const { db: fbDb } = assertFirebase();
    const [reporter, reported] = await Promise.all([
      this.getUserProfile(reporterId),
      this.getUserProfile(reportedUserId),
    ]);
    const id = `rep_${Date.now()}`;
    const report: ReportRecord = {
      id,
      reporterId,
      reporterName: reporter?.name || 'User',
      reportedUserId,
      reportedUserName: reported?.name || 'User',
      reason,
      details: details.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(fbDb, 'reports', id), report);
    return report;
  },

  async blockUser(blockerId: string, blockedUserId: string): Promise<void> {
    const { db: fbDb } = assertFirebase();
    const id = `${blockerId}_${blockedUserId}`;
    await setDoc(doc(fbDb, 'blocks', id), {
      id,
      blockerId,
      blockedUserId,
      createdAt: new Date().toISOString(),
    });
  },

  async unblockUser(blockerId: string, blockedUserId: string): Promise<void> {
    const { db: fbDb } = assertFirebase();
    await deleteDoc(doc(fbDb, 'blocks', `${blockerId}_${blockedUserId}`));
  },

  async getBlockedUserIds(uid: string): Promise<string[]> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDocs(query(collection(fbDb, 'blocks'), where('blockerId', '==', uid)));
    return snap.docs.map((d) => (d.data() as { blockedUserId: string }).blockedUserId);
  },

  async getMeetChecklist(matchId: string, uid: string): Promise<MeetChecklistState> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDoc(doc(fbDb, 'meetChecklists', `${matchId}_${uid}`));
    if (snap.exists()) return snap.data() as MeetChecklistState;
    return {
      matchId,
      userId: uid,
      metInPublic: false,
      discussedRentAndDeposit: false,
      visitedProperty: false,
      discussedResponsibilities: false,
      confirmedAgreement: false,
      updatedAt: new Date().toISOString(),
    };
  },

  async saveMeetChecklist(state: MeetChecklistState): Promise<void> {
    const { db: fbDb } = assertFirebase();
    await setDoc(doc(fbDb, 'meetChecklists', `${state.matchId}_${state.userId}`), {
      ...state,
      updatedAt: new Date().toISOString(),
    });
  },

  async deleteAccount(uid: string): Promise<void> {
    const { auth: fbAuth, db: fbDb } = assertFirebase();
    await deleteDoc(doc(fbDb, 'users', uid));
    await deleteDoc(doc(fbDb, 'preferences', uid));
    if (fbAuth.currentUser && fbAuth.currentUser.uid === uid) {
      await deleteUser(fbAuth.currentUser);
    }
  },

  async getAdminSnapshot() {
    const { db: fbDb } = assertFirebase();
    const [usersSnap, matchesSnap, verSnap, repSnap] = await Promise.all([
      getDocs(collection(fbDb, 'users')),
      getDocs(collection(fbDb, 'matches')),
      getDocs(collection(fbDb, 'verifications')),
      getDocs(collection(fbDb, 'reports')),
    ]);
    const users = usersSnap.docs.map((d) => d.data() as UserProfile);
    const verifications = verSnap.docs.map((d) => d.data() as VerificationRequest);
    const reports = repSnap.docs.map((d) => d.data() as ReportRecord);
    return {
      totalUsers: users.length,
      activeProfiles: users.filter((u) => u.onboardingComplete && u.isActive && !u.isSuspended).length,
      totalMatches: matchesSnap.size,
      pendingVerifications: verifications.filter((v) => v.status === 'pending').length,
      pendingReports: reports.filter((r) => r.status === 'pending').length,
      users,
      verifications,
      reports,
    };
  },

  async reviewVerification(
    verificationId: string,
    decision: Extract<VerificationStatus, 'verified' | 'rejected'>,
    notes?: string
  ): Promise<void> {
    const { db: fbDb } = assertFirebase();
    const nowIso = new Date().toISOString();
    const refDoc = doc(fbDb, 'verifications', verificationId);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) throw new Error('Verification request not found.');
    const req = snap.data() as VerificationRequest;
    await updateDoc(refDoc, { status: decision, reviewerNotes: notes || '', reviewedAt: nowIso });
    await updateDoc(doc(fbDb, 'users', req.userId), { verificationStatus: decision, updatedAt: nowIso });
  },

  async updateReportStatus(reportId: string, status: ReportRecord['status']): Promise<void> {
    const { db: fbDb } = assertFirebase();
    await updateDoc(doc(fbDb, 'reports', reportId), {
      status,
      reviewedAt: new Date().toISOString(),
    });
  },

  async toggleUserSuspension(uid: string): Promise<void> {
    const { db: fbDb } = assertFirebase();
    const user = await this.getUserProfile(uid);
    if (!user) throw new Error('User not found.');
    await updateDoc(doc(fbDb, 'users', uid), {
      isSuspended: !user.isSuspended,
      isActive: user.isSuspended ? true : false,
      updatedAt: new Date().toISOString(),
    });
  },

  async activateProSubscription(
    uid: string,
    subscription: SubscriptionInfo,
    payment: PaymentRecord
  ): Promise<UserProfile> {
    const { db: fbDb } = assertFirebase();
    const userRef = doc(fbDb, 'users', uid);
    await setDoc(
      userRef,
      {
        subscription,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    await setDoc(doc(fbDb, 'payments', payment.id), payment);
    const snap = await getDoc(userRef);
    return snap.data() as UserProfile;
  },

  async getUserPayments(uid: string): Promise<PaymentRecord[]> {
    const { db: fbDb } = assertFirebase();
    const snap = await getDocs(query(collection(fbDb, 'payments'), where('userId', '==', uid)));
    return snap.docs
      .map((d) => d.data() as PaymentRecord)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
};
