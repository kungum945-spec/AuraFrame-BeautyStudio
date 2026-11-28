import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  buildStudioProjectPayload,
  buildUserProfilePayload,
  db,
  formatFirestoreUserMessage,
  googleProvider,
  handleFirestoreError,
  isValidBlueprintDocId,
  OperationType,
  type StudioProjectRecord,
} from '../lib/firebase';
import type {
  CaptionPackage,
  PostCardCopy,
  PresenterConfig,
  ScriptPackage,
  StoreProductInfo,
  StudioSettings,
} from '../types/studio';

interface SaveProjectParams {
  existingProjectId: string | null;
  settings: StudioSettings;
  storeInfo: StoreProductInfo;
  presenter: PresenterConfig;
  scripts: ScriptPackage;
  captions: CaptionPackage;
  postCopy: PostCardCopy;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  cloudAplCode: string | null;
  savedProjects: StudioProjectRecord[];
  isSavingProject: boolean;
  syncNotice: string | null;
  syncError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  syncAplCodeToCloud: (aplCode: string) => Promise<void>;
  saveProjectToCloud: (params: SaveProjectParams) => Promise<string | null>;
  deleteProjectFromCloud: (projectId: string) => Promise<void>;
  clearSyncMessages: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function generateSafeProjectId(): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `proj_${raw.slice(0, 48)}`;
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cloudAplCode, setCloudAplCode] = useState<string | null>(null);
  const [profileExists, setProfileExists] = useState(false);
  const [savedProjects, setSavedProjects] = useState<StudioProjectRecord[]>([]);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudAplCode(null);
        setProfileExists(false);
        setSavedProjects([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // Attach Firestore listeners strictly after auth is ready and user is signed in
  useEffect(() => {
    if (!authReady || !user) return;
    if (!isValidBlueprintDocId(user.uid)) return;

    const profilePath = `users/${user.uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setProfileExists(snap.exists());
        if (snap.exists()) {
          const data = snap.data();
          if (typeof data.aplCode === 'string' && data.aplCode.trim()) {
            setCloudAplCode(data.aplCode.trim());
          }
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, profilePath);
        } catch (err) {
          setSyncError(formatFirestoreUserMessage(err));
        }
      }
    );

    const projectsPath = 'projects';
    const projectsQuery = query(
      collection(db, projectsPath),
      where('ownerId', '==', user.uid)
    );

    const unsubProjects = onSnapshot(
      projectsQuery,
      (snapshot) => {
        const list: StudioProjectRecord[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<StudioProjectRecord, 'id'>),
          id: d.id,
        }));
        list.sort((a, b) => {
          const aSec =
            a.updatedAt && typeof a.updatedAt === 'object' && 'seconds' in a.updatedAt
              ? Number(a.updatedAt.seconds)
              : 0;
          const bSec =
            b.updatedAt && typeof b.updatedAt === 'object' && 'seconds' in b.updatedAt
              ? Number(b.updatedAt.seconds)
              : 0;
          return bSec - aSec;
        });
        setSavedProjects(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, projectsPath);
        } catch (err) {
          setSyncError(formatFirestoreUserMessage(err));
        }
      }
    );

    return () => {
      unsubProfile();
      unsubProjects();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setSyncError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedUser = result.user;
      if (signedUser && isValidBlueprintDocId(signedUser.uid)) {
        const profilePath = `users/${signedUser.uid}`;
        try {
          await setDoc(
            doc(db, 'users', signedUser.uid),
            buildUserProfilePayload({
              uid: signedUser.uid,
              displayName: signedUser.displayName || 'ครีเอเตอร์บิวตี้',
              photoUrl: signedUser.photoURL || '',
              aplCode: cloudAplCode || 'APL-SKIN-FREE-2026',
              isCreate: true,
            })
          );
        } catch (err) {
          // If doc already exists, update displayName/photoUrl without failing sign-in
          try {
            await updateDoc(
              doc(db, 'users', signedUser.uid),
              buildUserProfilePayload({
                uid: signedUser.uid,
                displayName: signedUser.displayName || 'ครีเอเตอร์บิวตี้',
                photoUrl: signedUser.photoURL || '',
                aplCode: cloudAplCode || 'APL-SKIN-FREE-2026',
                isCreate: false,
              })
            );
          } catch (updateErr) {
            try {
              handleFirestoreError(updateErr, OperationType.WRITE, profilePath);
            } catch (formatted) {
              setSyncError(formatFirestoreUserMessage(formatted));
            }
          }
          void err;
        }
      }
      setSyncNotice('เข้าสู่ระบบด้วย Google สำเร็จ');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('ยกเลิกการเข้าสู่ระบบด้วย Google');
      } else {
        setAuthError('ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [cloudAplCode]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setSyncNotice(null);
    setSyncError(null);
    await signOut(auth);
  }, []);

  const syncAplCodeToCloud = useCallback(
    async (aplCode: string) => {
      if (!user || !isValidBlueprintDocId(user.uid)) return;
      const profilePath = `users/${user.uid}`;
      setSyncError(null);
      try {
        if (profileExists) {
          await updateDoc(
            doc(db, 'users', user.uid),
            buildUserProfilePayload({
              uid: user.uid,
              displayName: user.displayName || 'ครีเอเตอร์บิวตี้',
              photoUrl: user.photoURL || '',
              aplCode,
              isCreate: false,
            })
          );
        } else {
          await setDoc(
            doc(db, 'users', user.uid),
            buildUserProfilePayload({
              uid: user.uid,
              displayName: user.displayName || 'ครีเอเตอร์บิวตี้',
              photoUrl: user.photoURL || '',
              aplCode,
              isCreate: true,
            })
          );
        }
        setSyncNotice('บันทึกรหัส APL ลงบัญชี Google เรียบร้อยแล้ว');
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, profilePath);
        } catch (formatted) {
          setSyncError(formatFirestoreUserMessage(formatted));
        }
      }
    },
    [profileExists, user]
  );

  const saveProjectToCloud = useCallback(
    async (params: SaveProjectParams): Promise<string | null> => {
      if (!user) {
        setSyncError('กรุณาเข้าสู่ระบบด้วย Google ก่อนบันทึกโปรเจกต์ลง Firestore');
        return null;
      }
      if (!isValidBlueprintDocId(user.uid)) {
        setSyncError('รหัสผู้ใช้งานไม่ถูกต้อง');
        return null;
      }
      setIsSavingProject(true);
      setSyncError(null);
      setSyncNotice(null);

      const isUpdate = Boolean(
        params.existingProjectId && isValidBlueprintDocId(params.existingProjectId)
      );
      const targetId = isUpdate
        ? (params.existingProjectId as string)
        : generateSafeProjectId();
      const docPath = `projects/${targetId}`;

      try {
        if (isUpdate) {
          await updateDoc(
            doc(db, 'projects', targetId),
            buildStudioProjectPayload({
              ownerId: user.uid,
              settings: params.settings,
              storeInfo: params.storeInfo,
              presenter: params.presenter,
              scripts: params.scripts,
              captions: params.captions,
              postCopy: params.postCopy,
              isCreate: false,
            })
          );
        } else {
          await setDoc(
            doc(db, 'projects', targetId),
            buildStudioProjectPayload({
              ownerId: user.uid,
              settings: params.settings,
              storeInfo: params.storeInfo,
              presenter: params.presenter,
              scripts: params.scripts,
              captions: params.captions,
              postCopy: params.postCopy,
              isCreate: true,
            })
          );
        }
        setSyncNotice('บันทึกโปรเจกต์ลง Firestore สำเร็จ');
        return targetId;
      } catch (error) {
        try {
          handleFirestoreError(
            error,
            isUpdate ? OperationType.UPDATE : OperationType.CREATE,
            docPath
          );
        } catch (formatted) {
          setSyncError(formatFirestoreUserMessage(formatted));
        }
        return null;
      } finally {
        setIsSavingProject(false);
      }
    },
    [user]
  );

  const deleteProjectFromCloud = useCallback(
    async (projectId: string) => {
      if (!user || !isValidBlueprintDocId(projectId)) return;
      const docPath = `projects/${projectId}`;
      setSyncError(null);
      try {
        await deleteDoc(doc(db, 'projects', projectId));
        setSyncNotice('ลบโปรเจกต์ออกจาก Firestore แล้ว');
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        } catch (formatted) {
          setSyncError(formatFirestoreUserMessage(formatted));
        }
      }
    },
    [user]
  );

  const clearSyncMessages = useCallback(() => {
    setAuthError(null);
    setSyncNotice(null);
    setSyncError(null);
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isSigningIn,
        authError,
        cloudAplCode,
        savedProjects,
        isSavingProject,
        syncNotice,
        syncError,
        signInWithGoogle,
        signOutUser,
        syncAplCodeToCloud,
        saveProjectToCloud,
        deleteProjectFromCloud,
        clearSyncMessages,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
