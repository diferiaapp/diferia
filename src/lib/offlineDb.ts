import type {
  EstadoVe,
  Fair,
  FairCatalog,
  FavoriteStand,
  Language,
  MunicipioVe,
  RaffleTicket,
  Stand,
  StandLead,
  SyncQueueItem,
  VisitorNote,
  VisitorProfile,
} from '../types';
import { FISS_2027_SEED } from '../data/seedData';
import { isSupabaseConfigured, supabase } from './supabase';

const VISITOR_UUID_KEY = 'diferia_visitor_uuid';
const VISITOR_PROFILE_KEY = 'diferia_visitor_profile';
const FAVORITES_KEY = 'diferia_favorites_v1';
const SELECTED_FAIR_KEY = 'diferia_selected_fair_id';
const CATALOG_CACHE_PREFIX = 'diferia_catalog_cache_v3_';
const EXPO_JSON_PREFIX = 'diferia_expo_json_v1_';
const DB_NAME = 'diferia_offline_db';
const DB_VERSION = 1;

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getOrCreateVisitorUuid(): string {
  const params = new URLSearchParams(window.location.search);
  const recoveryUuid = params.get('rec');
  if (recoveryUuid && recoveryUuid.length >= 16) {
    localStorage.setItem(VISITOR_UUID_KEY, recoveryUuid);
    return recoveryUuid;
  }

  let existing = localStorage.getItem(VISITOR_UUID_KEY);
  if (!existing) {
    existing = generateUuid();
    localStorage.setItem(VISITOR_UUID_KEY, existing);
  }
  return existing;
}

export function getVisitorProfile(): VisitorProfile {
  const uuid = getOrCreateVisitorUuid();
  const raw = localStorage.getItem(VISITOR_PROFILE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as VisitorProfile;
      return { ...parsed, visitor_uuid: uuid };
    } catch {
      // ignore malformed cache
    }
  }
  return {
    visitor_uuid: uuid,
    full_name: '',
    whatsapp: '',
    company: '',
    preferred_lang: 'es',
  };
}

export function saveVisitorProfile(profile: VisitorProfile): void {
  localStorage.setItem(VISITOR_PROFILE_KEY, JSON.stringify(profile));
}

export function setVisitorPreferredLang(lang: Language): void {
  const profile = getVisitorProfile();
  saveVisitorProfile({ ...profile, preferred_lang: lang });
}

export function getSelectedFairId(): string | null {
  return localStorage.getItem(SELECTED_FAIR_KEY);
}

export function setSelectedFairId(fairId: string): void {
  localStorage.setItem(SELECTED_FAIR_KEY, fairId);
}

export function isExpoOfflineReady(expoId: string): boolean {
  return Boolean(localStorage.getItem(`${EXPO_JSON_PREFIX}${expoId}`));
}

export async function downloadExpoOfflineJson(
  fairId: string,
  expoId: string,
  fallbackCatalog: FairCatalog
): Promise<{ standsCount: number; downloadedAt: string }> {
  let stands = fallbackCatalog.stands.filter((s) => s.expo_id === expoId);
  let venues = fallbackCatalog.venues.filter((v) => v.expo_id === expoId);
  let raffles = fallbackCatalog.raffles.filter((r) => r.expo_id === expoId);

  if (isSupabaseConfigured && supabase && navigator.onLine) {
    try {
      const [sRes, vRes, rRes] = await Promise.all([
        supabase.from('stands').select('*').eq('fair_id', fairId).eq('expo_id', expoId).eq('is_active', true),
        supabase.from('venues').select('*').eq('fair_id', fairId).eq('expo_id', expoId).order('sort_order'),
        supabase.from('raffles').select('*').eq('fair_id', fairId).eq('expo_id', expoId).eq('is_active', true),
      ]);
      if (sRes.data) stands = sRes.data;
      if (vRes.data) venues = vRes.data;
      if (rRes.data) raffles = rRes.data;
    } catch {
      // use local fallback
    }
  }

  const payload = {
    fairId,
    expoId,
    stands,
    venues,
    raffles,
    downloadedAt: new Date().toISOString(),
  };
  localStorage.setItem(`${EXPO_JSON_PREFIX}${expoId}`, JSON.stringify(payload));
  return { standsCount: stands.length, downloadedAt: payload.downloadedAt };
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('sync_queue')) {
        db.createObjectStore('sync_queue', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('leads')) {
        db.createObjectStore('leads', { keyPath: 'client_event_id' });
      }
      if (!db.objectStoreNames.contains('tickets')) {
        db.createObjectStore('tickets', { keyPath: 'client_event_id' });
      }
      if (!db.objectStoreNames.contains('notes')) {
        db.createObjectStore('notes', { keyPath: 'client_event_id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function getCachedCatalog(fairId?: string | null): FairCatalog {
  const targetId = fairId || getSelectedFairId() || FISS_2027_SEED.fair.id;
  const raw = localStorage.getItem(`${CATALOG_CACHE_PREFIX}${targetId}`);
  if (raw) {
    try {
      return JSON.parse(raw) as FairCatalog;
    } catch {
      // fallback to seed
    }
  }

  const seedFair = FISS_2027_SEED.fairs.find((f) => f.id === targetId);
  if (seedFair && seedFair.id !== FISS_2027_SEED.fair.id) {
    return {
      ...FISS_2027_SEED,
      fair: seedFair,
      municipios: [],
      categories: FISS_2027_SEED.categories,
      sponsors: [],
      expos: [],
      venues: [],
      stands: [],
      events: [],
      raffles: [],
      news: [],
      aliados: [],
      diGuiskiTrending: [],
    };
  }

  localStorage.setItem(`${CATALOG_CACHE_PREFIX}${FISS_2027_SEED.fair.id}`, JSON.stringify(FISS_2027_SEED));
  return FISS_2027_SEED;
}

export async function refreshCatalogFromSupabase(preferredFairId?: string | null): Promise<FairCatalog> {
  const local = getCachedCatalog(preferredFairId);
  if (!isSupabaseConfigured || !supabase || !navigator.onLine) {
    return local;
  }

  try {
    const [fairsRes, estadosRes, categoriesRes, deportesRes, espectaculosRes] = await Promise.all([
      supabase.from('fairs').select('*').eq('is_active', true).order('active_year', { ascending: false }),
      supabase.from('estados_ve').select('*').order('name'),
      supabase.from('categorias_productos_servicios').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('tabla_deportes').select('*').order('id'),
      supabase.from('tabla_espectaculos').select('*').order('id'),
    ]);

    const allFairs: Fair[] = fairsRes.data?.length ? fairsRes.data : local.fairs;
    const allEstados: EstadoVe[] = estadosRes.data || local.estados || [];
    const allCategories = !categoriesRes.error && categoriesRes.data?.length ? categoriesRes.data : local.categories;
    const deporteCategories = !deportesRes.error && deportesRes.data?.length ? deportesRes.data : local.deporteCategories || FISS_2027_SEED.deporteCategories;
    const espectaculoCategories = !espectaculosRes.error && espectaculosRes.data?.length ? espectaculosRes.data : local.espectaculoCategories || FISS_2027_SEED.espectaculoCategories;
    const targetFairId = preferredFairId || getSelectedFairId();
    const activeFair =
      (targetFairId ? allFairs.find((f) => f.id === targetFairId) : null) || allFairs[0] || local.fair;

    setSelectedFairId(activeFair.id);

    const [
      plansRes,
      municipiosRes,
      sponsorsRes,
      exposRes,
      venuesRes,
      standsRes,
      eventsRes,
      rafflesRes,
      newsRes,
      aliadosRes,
      trendingRes,
    ] = await Promise.all([
      supabase.from('plans').select('*').order('sort_order'),
      activeFair.estado_id
        ? supabase.from('municipios_ve').select('*').eq('estado_id', activeFair.estado_id).order('name')
        : Promise.resolve({ data: [] as MunicipioVe[], error: null }),
      supabase.from('sponsors').select('*').eq('fair_id', activeFair.id),
      supabase.from('fairs_expos').select('*').eq('fair_id', activeFair.id).eq('is_active', true).order('sort_order'),
      supabase.from('venues').select('*').eq('fair_id', activeFair.id).order('sort_order'),
      supabase.from('stands').select('*').eq('fair_id', activeFair.id).eq('is_active', true),
      supabase.from('events').select('*').eq('fair_id', activeFair.id).order('starts_at'),
      supabase.from('raffles').select('*').eq('fair_id', activeFair.id).eq('is_active', true),
      supabase.from('fair_news').select('*').eq('fair_id', activeFair.id).order('published_at', { ascending: false }),
      supabase.from('fairs_aliados').select('*').eq('fair_id', activeFair.id).eq('is_active', true).order('is_featured', { ascending: false }),
      supabase.from('fairs_diguiski_trending').select('*').eq('fair_id', activeFair.id).eq('is_active', true).order('sort_order'),
    ]);

    const plans = plansRes.data?.length ? plansRes.data : local.plans;
    const plansById = new Map(plans.map((p) => [p.id, p]));

    const updated: FairCatalog = {
      fair: activeFair,
      fairs: allFairs,
      estados: allEstados,
      municipios: !municipiosRes.error && municipiosRes.data?.length ? municipiosRes.data : local.municipios || [],
      categories: allCategories,
      deporteCategories,
      espectaculoCategories,
      sponsors: sponsorsRes.data || [],
      expos: !exposRes.error && exposRes.data ? exposRes.data : activeFair.code === 'FISS2027' ? FISS_2027_SEED.expos : [],
      plans,
      venues: venuesRes.data || [],
      stands: (standsRes.data || []).map((s) => ({
        ...s,
        plan_slug: plansById.get(s.plan_id)?.slug || 'bronce',
      })),
      events: eventsRes.data || [],
      raffles: rafflesRes.data || [],
      news: !newsRes.error && newsRes.data ? newsRes.data : activeFair.code === 'FISS2027' ? FISS_2027_SEED.news : [],
      aliados: !aliadosRes.error && aliadosRes.data
        ? (aliadosRes.data as FairCatalog['aliados']).map((a) => ({
            ...a,
            plan_slug: a.plan_id ? plansById.get(a.plan_id)?.slug || 'bronce' : 'bronce',
          }))
        : activeFair.code === 'FISS2027'
        ? FISS_2027_SEED.aliados
        : [],
      diGuiskiTrending: !trendingRes.error && trendingRes.data
        ? trendingRes.data
        : activeFair.code === 'FISS2027'
        ? FISS_2027_SEED.diGuiskiTrending
        : [],
      cachedAt: new Date().toISOString(),
    };

    localStorage.setItem(`${CATALOG_CACHE_PREFIX}${activeFair.id}`, JSON.stringify(updated));
    return updated;
  } catch {
    return local;
  }
}

export async function queueLead(lead: StandLead): Promise<void> {
  await idbPut('leads', lead);
  await idbPut<SyncQueueItem>('sync_queue', {
    id: lead.client_event_id,
    type: 'lead',
    payload: lead,
    createdAt: lead.created_at,
  });
  void flushSyncQueue();
}

export async function queueRaffleTicket(ticket: RaffleTicket): Promise<void> {
  await idbPut('tickets', ticket);
  await idbPut<SyncQueueItem>('sync_queue', {
    id: ticket.client_event_id,
    type: 'ticket',
    payload: ticket,
    createdAt: ticket.created_at,
  });
  void flushSyncQueue();
}

export async function queueVisitorNote(note: VisitorNote): Promise<void> {
  await idbPut('notes', note);
  await idbPut<SyncQueueItem>('sync_queue', {
    id: note.client_event_id,
    type: 'note',
    payload: note,
    createdAt: note.created_at,
  });
  void flushSyncQueue();
}

export async function queueStandScan(fairId: string, standId: string): Promise<void> {
  const visitorUuid = getOrCreateVisitorUuid();
  const id = `scan_${standId}_${visitorUuid}_${Math.floor(Date.now() / 60000)}`;
  await idbPut<SyncQueueItem>('sync_queue', {
    id,
    type: 'scan',
    payload: {
      client_event_id: id,
      fair_id: fairId,
      stand_id: standId,
      visitor_uuid: visitorUuid,
      scanned_at: new Date().toISOString(),
    },
    createdAt: new Date().toISOString(),
  });
  void flushSyncQueue();
}

export function getFavorites(): FavoriteStand[] {
  const raw = localStorage.getItem(FAVORITES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as FavoriteStand[];
  } catch {
    return [];
  }
}

export function toggleFavoriteStand(stand: Stand): FavoriteStand[] {
  const list = getFavorites();
  const exists = list.some((f) => f.stand_id === stand.id);
  const next = exists
    ? list.filter((f) => f.stand_id !== stand.id)
    : [
        {
          stand_id: stand.id,
          fair_id: stand.fair_id,
          expo_id: stand.expo_id || null,
          stand_name: stand.name,
          stand_number: stand.stand_number,
          created_at: new Date().toISOString(),
        },
        ...list,
      ];
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  return next;
}

export async function clearExpoNotesAndFavorites(expoId: string): Promise<void> {
  // Clear favorites for this expo
  const favs = getFavorites();
  const remainingFavs =
    expoId === 'all' ? [] : favs.filter((f) => f.expo_id !== expoId);
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(remainingFavs));

  // Clear local notes for this expo
  const notes = await idbGetAll<VisitorNote>('notes');
  for (const n of notes) {
    if (expoId === 'all' || n.expo_id === expoId) {
      await idbDelete('notes', n.client_event_id);
    }
  }
}

export async function getLocalJourney(): Promise<{
  leads: StandLead[];
  tickets: RaffleTicket[];
  notes: VisitorNote[];
  favorites: FavoriteStand[];
  pendingCount: number;
}> {
  const [leads, tickets, notes, queue] = await Promise.all([
    idbGetAll<StandLead>('leads'),
    idbGetAll<RaffleTicket>('tickets'),
    idbGetAll<VisitorNote>('notes'),
    idbGetAll<SyncQueueItem>('sync_queue'),
  ]);
  return {
    leads: leads.sort((a, b) => b.created_at.localeCompare(a.created_at)),
    tickets: tickets.sort((a, b) => b.created_at.localeCompare(a.created_at)),
    notes: notes.sort((a, b) => b.created_at.localeCompare(a.created_at)),
    favorites: getFavorites(),
    pendingCount: queue.length,
  };
}

export async function flushSyncQueue(): Promise<number> {
  if (!navigator.onLine || !isSupabaseConfigured || !supabase) {
    return 0;
  }

  const queue = await idbGetAll<SyncQueueItem>('sync_queue');
  let synced = 0;

  for (const item of queue) {
    try {
      if (item.type === 'lead') {
        const { stand_name: _sn, synced: _sy, ...dbLead } = item.payload;
        const { error } = await supabase.from('stand_leads').upsert(dbLead, { onConflict: 'client_event_id' });
        if (!error) {
          await idbPut('leads', { ...item.payload, synced: true });
          await idbDelete('sync_queue', item.id);
          synced++;
        }
      } else if (item.type === 'ticket') {
        const { raffle_title: _rt, synced: _sy, ...dbTicket } = item.payload;
        const { error } = await supabase.from('raffle_tickets').upsert(dbTicket, { onConflict: 'client_event_id' });
        if (!error) {
          await idbPut('tickets', { ...item.payload, synced: true });
          await idbDelete('sync_queue', item.id);
          synced++;
        }
      } else if (item.type === 'note') {
        const { stand_name: _sn, synced: _sy, expo_id: _ex, photo_data_url, ...rest } = item.payload;
        const { error } = await supabase.from('visitor_notes').upsert(
          { ...rest, photo_url: photo_data_url || null },
          { onConflict: 'client_event_id' }
        );
        if (!error) {
          await idbPut('notes', { ...item.payload, synced: true });
          await idbDelete('sync_queue', item.id);
          synced++;
        }
      } else if (item.type === 'scan') {
        const { error } = await supabase.from('stand_scans').upsert(item.payload, { onConflict: 'client_event_id' });
        if (!error) {
          await idbDelete('sync_queue', item.id);
          synced++;
        }
      }
    } catch {
      break;
    }
  }

  return synced;
}

export async function compressImageToDataUrl(file: File, maxBytes = 380 * 1024): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1024;
  let width = bitmap.width;
  let height = bitmap.height;

  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.8;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length * 0.75 > maxBytes && quality > 0.35) {
    quality -= 0.15;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

export async function uploadMediaImage(file: File, folder = 'uploads'): Promise<string> {
  const dataUrl = await compressImageToDataUrl(file);
  if (!isSupabaseConfigured || !supabase || !navigator.onLine) {
    return dataUrl;
  }
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await supabase.storage
      .from('diferia-media')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    if (error) return dataUrl;
    const { data } = supabase.storage.from('diferia-media').getPublicUrl(path);
    return data.publicUrl || dataUrl;
  } catch {
    return dataUrl;
  }
}
