const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_TOTAL_FILE_BYTES = 1.5 * 1024 * 1024;

interface StoredDraft<T> {
  data: Partial<T>;
  savedAt: number;
}

interface SerializedFile {
  name: string;
  type: string;
  lastModified: number;
  dataUrl: string;
}

export function loadFormDraft<T extends Record<string, unknown>>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as StoredDraft<T>;
    if (!parsed || typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      localStorage.removeItem(key);
      return fallback;
    }
    const data =
      parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
        ? parsed.data
        : {};
    return { ...fallback, ...data };
  } catch {
    return fallback;
  }
}

export function saveFormDraft<T extends Record<string, unknown>>(key: string, data: T): void {
  try {
    const hasContent = Object.values(data).some((v) =>
      typeof v === 'string' ? v.trim().length > 0 : v === true
    );
    if (!hasContent) {
      localStorage.removeItem(key);
      return;
    }
    const payload: StoredDraft<T> = { data, savedAt: Date.now() };
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearFormDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

/**
 * Persist small files across login redirects in sessionStorage.
 * Returns true if all files fit under the size cap, false if skipped due to size.
 */
export async function saveFileDrafts(key: string, files: File[]): Promise<boolean> {
  try {
    if (!files.length) {
      sessionStorage.removeItem(key);
      return true;
    }
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
    if (totalBytes > MAX_TOTAL_FILE_BYTES) {
      sessionStorage.removeItem(key);
      return false;
    }
    const serialized: SerializedFile[] = await Promise.all(
      files.map(async (f) => ({
        name: f.name,
        type: f.type,
        lastModified: f.lastModified,
        dataUrl: await fileToDataUrl(f),
      }))
    );
    sessionStorage.setItem(key, JSON.stringify(serialized));
    return true;
  } catch {
    return false;
  }
}

export async function loadFileDrafts(key: string): Promise<File[]> {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SerializedFile[];
    if (!Array.isArray(parsed)) return [];
    const restored = await Promise.all(
      parsed.map(async (item) => {
        const res = await fetch(item.dataUrl);
        const blob = await res.blob();
        return new File([blob], item.name, {
          type: item.type || blob.type,
          lastModified: item.lastModified || Date.now(),
        });
      })
    );
    return restored;
  } catch {
    return [];
  }
}

export function clearFileDrafts(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
