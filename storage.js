const PROGRESS_STORAGE_KEY = "bokiProgress";
const CORRUPTED_PROGRESS_BACKUP_PREFIX = "bokiProgressBackup";
const ATTEMPTS_STORAGE_KEY = "bokiAttempts";
const CORRUPTED_ATTEMPTS_BACKUP_PREFIX = "bokiAttemptsBackup";

function getDefaultProgress() {
  return {};
}

function getDefaultAttempts() {
  return [];
}

function backupCorruptedStorage(prefix, rawValue) {
  if (!rawValue) return;
  try {
    const backupKey = `${prefix}_${new Date().toISOString()}`;
    localStorage.setItem(backupKey, rawValue);
  } catch (backupError) {
    console.warn("Failed to back up corrupted localStorage data.", backupError);
  }
}

function loadProgress() {
  let rawProgress = null;
  try {
    rawProgress = localStorage.getItem(PROGRESS_STORAGE_KEY);
    return rawProgress ? JSON.parse(rawProgress) : getDefaultProgress();
  } catch (error) {
    console.warn("Failed to load progress. Starting with an empty progress object.", error);
    backupCorruptedStorage(CORRUPTED_PROGRESS_BACKUP_PREFIX, rawProgress);
    return getDefaultProgress();
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch (error) {
    console.warn("Failed to save progress.", error);
    return false;
  }
}

function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_STORAGE_KEY);
    return getDefaultProgress();
  } catch (error) {
    console.warn("Failed to clear progress. Keeping the current progress.", error);
    return loadProgress();
  }
}

function loadAttempts() {
  let rawAttempts = null;
  try {
    rawAttempts = localStorage.getItem(ATTEMPTS_STORAGE_KEY);
    if (!rawAttempts) return getDefaultAttempts();
    const parsedAttempts = JSON.parse(rawAttempts);
    return Array.isArray(parsedAttempts) ? parsedAttempts : getDefaultAttempts();
  } catch (error) {
    console.warn("Failed to load answer attempt history. Starting with an empty attempt history.", error);
    backupCorruptedStorage(CORRUPTED_ATTEMPTS_BACKUP_PREFIX, rawAttempts);
    return getDefaultAttempts();
  }
}

function saveAttempts(attempts) {
  try {
    localStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(Array.isArray(attempts) ? attempts : getDefaultAttempts()));
    return true;
  } catch (error) {
    console.warn("Failed to save answer attempt history.", error);
    return false;
  }
}

function addAttempt(attempt) {
  const attempts = loadAttempts();
  attempts.push(attempt);
  const saved = saveAttempts(attempts);
  if (saved) return attempts;
  console.warn("Answer attempt was not saved. Returning the last readable attempt history.");
  return loadAttempts();
}

function clearAttempts() {
  try {
    localStorage.removeItem(ATTEMPTS_STORAGE_KEY);
    return getDefaultAttempts();
  } catch (error) {
    console.warn("Failed to clear answer attempt history. Keeping the current attempt history.", error);
    return loadAttempts();
  }
}
