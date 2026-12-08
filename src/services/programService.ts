import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import type { ProgramCategory, ProgramDraft, ProgramItem, ProgramRuntime } from '../types/program';
import { PROGRAM_CONSTRAINTS, validateProgramDraft } from '../utils/programLogic';

const PROGRAMS_COLLECTION = 'programs';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapProgramDoc(id: string, data: Record<string, unknown>): ProgramItem {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Programme sans titre',
    description: typeof data.description === 'string' ? data.description : '',
    category: (data.category as ProgramCategory) || 'Utilitaire',
    runtime: (data.runtime as ProgramRuntime) || 'web',
    code: typeof data.code === 'string' ? data.code : '',
    defaultInput: typeof data.defaultInput === 'string' ? data.defaultInput : '',
    authorId: typeof data.authorId === 'string' ? data.authorId : '',
    authorName: typeof data.authorName === 'string' ? data.authorName : 'Utilisateur',
    isPublic: Boolean(data.isPublic),
    likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
    runsCount: typeof data.runsCount === 'number' ? data.runsCount : 0,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
    isStarter: false,
  };
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function fetchPublicPrograms(): Promise<ProgramItem[]> {
  try {
    const q = query(
      collection(db, PROGRAMS_COLLECTION),
      where('isPublic', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapProgramDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROGRAMS_COLLECTION);
  }
}

export async function fetchProgramById(programId: string): Promise<ProgramItem | null> {
  const path = `${PROGRAMS_COLLECTION}/${programId}`;
  try {
    const snap = await getDoc(doc(db, PROGRAMS_COLLECTION, programId));
    if (!snap.exists()) return null;
    return mapProgramDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserPrograms(uid: string): Promise<ProgramItem[]> {
  try {
    const q = query(
      collection(db, PROGRAMS_COLLECTION),
      where('authorId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapProgramDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROGRAMS_COLLECTION);
  }
}

export async function createProgram(
  user: User,
  draft: ProgramDraft,
): Promise<ProgramItem> {
  const validation = validateProgramDraft(draft);
  if (!validation.valid) {
    throw new Error('Le formulaire contient des erreurs de validation.');
  }
  const { sanitized } = validation;
  const docRef = doc(collection(db, PROGRAMS_COLLECTION));
  const rawName = (user.displayName || 'Créateur').trim() || 'Créateur';
  const authorName = rawName.slice(0, PROGRAM_CONSTRAINTS.AUTHOR_NAME_MAX);
  const path = `${PROGRAMS_COLLECTION}/${docRef.id}`;

  try {
    await setDoc(docRef, {
      title: sanitized.title,
      description: sanitized.description,
      category: sanitized.category,
      runtime: sanitized.runtime,
      code: sanitized.code,
      defaultInput: sanitized.defaultInput,
      authorId: user.uid,
      authorName,
      isPublic: sanitized.isPublic,
      likesCount: 0,
      runsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: docRef.id,
      ...sanitized,
      authorId: user.uid,
      authorName,
      likesCount: 0,
      runsCount: 0,
      createdAtMs: now,
      updatedAtMs: now,
      isStarter: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProgram(
  programId: string,
  draft: ProgramDraft,
): Promise<void> {
  const validation = validateProgramDraft(draft);
  if (!validation.valid) {
    throw new Error('Le formulaire contient des erreurs de validation.');
  }
  const { sanitized } = validation;
  const path = `${PROGRAMS_COLLECTION}/${programId}`;
  try {
    await updateDoc(doc(db, PROGRAMS_COLLECTION, programId), {
      title: sanitized.title,
      description: sanitized.description,
      category: sanitized.category,
      runtime: sanitized.runtime,
      code: sanitized.code,
      defaultInput: sanitized.defaultInput,
      isPublic: sanitized.isPublic,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProgram(programId: string): Promise<void> {
  const path = `${PROGRAMS_COLLECTION}/${programId}`;
  try {
    await deleteDoc(doc(db, PROGRAMS_COLLECTION, programId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkUserLike(programId: string, uid: string): Promise<boolean> {
  const path = `${PROGRAMS_COLLECTION}/${programId}/likes/${uid}`;
  try {
    const snap = await getDoc(doc(db, PROGRAMS_COLLECTION, programId, 'likes', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function toggleProgramLike(
  programId: string,
  uid: string,
  currentlyLiked: boolean,
): Promise<boolean> {
  const path = `${PROGRAMS_COLLECTION}/${programId}/likes/${uid}`;
  try {
    const batch = writeBatch(db);
    const programRef = doc(db, PROGRAMS_COLLECTION, programId);
    const likeRef = doc(db, PROGRAMS_COLLECTION, programId, 'likes', uid);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(programRef, { likesCount: increment(-1) });
    } else {
      batch.set(likeRef, {
        userId: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(programRef, { likesCount: increment(1) });
    }
    await batch.commit();
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function incrementProgramRun(programId: string): Promise<void> {
  const path = `${PROGRAMS_COLLECTION}/${programId}`;
  try {
    await updateDoc(doc(db, PROGRAMS_COLLECTION, programId), {
      runsCount: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
