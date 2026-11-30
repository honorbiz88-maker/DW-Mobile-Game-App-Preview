// Isolated career storage foundation. No gameplay or Firebase side effects.
export function createCareerStore(storage) {
  const prefix = "delwin_career_v2:";
  const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const parse = raw => JSON.parse(raw);
  const key = uid => prefix + (uid === null ? "guest" : "account:" + encodeURIComponent(uid));
  function validateUid(uid) {
    if (uid !== null && (typeof uid !== "string" || !uid.trim())) throw new Error("Invalid career identity");
  }
  function read(uid) {
    validateUid(uid);
    const raw = storage.getItem(key(uid));
    if (raw === null) return null;
    const record = parse(raw);
    if (!object(record) || record.version !== 2 || record.uid !== uid || !object(record.payload)
      || !Number.isSafeInteger(record.baseRevision) || record.baseRevision < 0
      || typeof record.dirty !== "boolean" || typeof record.checkpointId !== "string" || !record.checkpointId)
      throw new Error("Invalid career record");
    return record;
  }
  function write(uid, record) {
    validateUid(uid);
    if (!object(record) || record.uid !== uid || record.version !== 2 || !object(record.payload)
      || !Number.isSafeInteger(record.baseRevision) || record.baseRevision < 0
      || typeof record.dirty !== "boolean" || typeof record.checkpointId !== "string" || !record.checkpointId)
      throw new Error("Invalid career record");
    const raw = JSON.stringify(record);
    storage.setItem(key(uid), raw);
    if (storage.getItem(key(uid)) !== raw) throw new Error("Career storage verification failed");
    return read(uid);
  }
  // Explicit migration only. Never delete legacy keys or overwrite a migrated record.
  // A missing baseline is NOT proof that a legacy snapshot can replace cloud data.
  function migrate(uid) {
    validateUid(uid);
    const existing = read(uid);
    if (existing) return existing;
    const owner = storage.getItem("delwin_cloud_owner_uid");
    const active = owner === uid;
    const archive = uid === null ? null : "delwin_account_" + uid + "_";
    const raw = active ? storage.getItem("delwin_v4_save") : archive ? storage.getItem(archive + "career") : null;
    const outboxRaw = uid === null ? null : storage.getItem(active ? "delwin_cloud_pending_outbox_v1" : archive + "outbox");
    if (raw === null && outboxRaw === null) return null;
    const payload = raw === null ? null : parse(raw);
    if (raw !== null && !object(payload)) throw new Error("Invalid legacy career");
    const outbox = outboxRaw === null ? null : parse(outboxRaw);
    if (outboxRaw !== null && (!object(outbox) || outbox.uid !== uid || !object(outbox.payload))) {
      throw Object.assign(new Error("Legacy pending backup requires review"), {code:"save/migration-review"});
    }
    const revisionRaw = storage.getItem(active ? "delwin_cloud_revision" : archive + "revision");
    const revision = Number(revisionRaw || 0);
    if (!Number.isSafeInteger(revision) || revision < 0) throw new Error("Invalid legacy revision");
    const baselineRaw = uid === null ? null : storage.getItem(active ? "delwin_cloud_synced_snapshot" : archive + "baseline");
    const baseline = baselineRaw === null ? null : parse(baselineRaw);
    if (baseline !== null && !object(baseline)) throw new Error("Invalid legacy baseline");
    const backupKey = key(uid) + ":legacy-backup";
    const backup = JSON.stringify({raw, owner: uid, revisionRaw, baselineRaw, ...(outboxRaw === null ? {} : {outboxRaw})});
    const prior = storage.getItem(backupKey);
    if (prior !== null && prior !== backup) throw new Error("Legacy migration backup differs; review required");
    if (prior === null) storage.setItem(backupKey, backup);
    if (storage.getItem(backupKey) !== backup) throw new Error("Legacy backup verification failed");
    return write(uid, {version:2, uid, payload:payload??outbox.payload, baseRevision:uid === null ? 0 : revision,
      checkpointId:"legacy-import", dirty:true, migrationNeedsReview:uid !== null,
      legacyBaseline:baseline, ...(outbox ? {legacyPendingPayload:outbox.payload} : {})});
  }
  function exportRecovery(uid) {
    const career = read(uid);
    if (!career) return null;
    return JSON.stringify({format:"delwin-career-recovery",version:1,career}, null, 2);
  }
  return Object.freeze({read, write, migrate, exportRecovery});
}
