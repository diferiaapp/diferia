export type Language = 'es' | 'en' | 'fr';

export type I18nMap = Partial<Record<Language, string>>;

export type PlanSlug = 'bronce' | 'silver' | 'gold';

export const APP_LOGO_FALLBACK = '/logo-diferia.jpg';

export interface EstadoVe {
  id: string;
  code: string;
  name: string;
  bandera_estado?: string | null;
}

export interface MunicipioVe {
  id: string;
  estado_id: string;
  name: string;
  bandera_municipio?: string | null;
  escudo_municipio?: string | null;
}

export interface CategoriaProductoServicio {
  id: string;
  slug: string;
  scope: 'stand' | 'aliado' | 'ambos';
  name: string;
  name_i18n: I18nMap;
  sort_order: number;
}

export interface DeporteCategoria {
  id: number;
  categoria_deportes: string;
  icono_categoria: string;
}

export interface EspectaculoCategoria {
  id: number;
  categoria_espectaculos: string;
  icono_espectaculos: string;
}

export interface Sponsor {
  id: string;
  fair_id: string;
  name: string;
  tier?: string;
  logo_url?: string | null;
  banner_patrocinio?: string | null;
  website_url?: string | null;
}

export interface Plan {
  id: string;
  slug: PlanSlug;
  name: string;
  description_i18n: I18nMap;
  max_pdfs: number;
  max_pdf_mb: number;
  allow_raffles: boolean;
  allow_lead_export: boolean;
  allow_di_guiski: boolean;
  allow_sponsor_banner: boolean;
  featured_placement: boolean;
}

export interface Fair {
  id: string;
  code: string;
  slug: string;
  name: string;
  name_i18n: I18nMap;
  summary: string;
  summary_i18n: I18nMap;
  active_year: number;
  start_date: string;
  end_date: string;
  status: 'celebrada' | 'activa' | 'futura';
  location_state: string;
  location_municipality: string;
  estado_id?: string | null;
  municipio_id?: string | null;
  edo_bandera?: string | null;
  poster_url?: string | null;
  logo_url?: string | null;
  backing_espectaculos?: string | null;
  backing_deportes?: string | null;
  backing_aliados?: string | null;
  backing_expoferias?: string | null;
  organizer_name: string;
  theme_primary: string;
  theme_secondary: string;
  theme_base: string;
  di_guiski_url: string;
  travelfest_url: string;
  banner_turismo?: string | null;
  turismo_link?: string | null;
  permite_autoregistro?: boolean;
  emergency_url?: string;
  emergencias_medicas?: string | null;
}

export interface FairExpo {
  id: string;
  fair_id: string;
  code: string;
  name: string;
  name_i18n: I18nMap;
  summary: string;
  summary_i18n: I18nMap;
  organizer_name: string;
  start_date: string;
  end_date: string;
  contact_info?: string;
  whatsapp?: string;
  logo_url?: string | null;
  poster_url?: string | null;
  direccion_expo?: string | null;
  instagram_cta?: string | null;
  tiktok_cta?: string | null;
  pagina_cta?: string | null;
  correo_cta?: string | null;
  estado_id?: string | null;
  municipio_id?: string | null;
  edo_bandera?: string | null;
  sort_order: number;
}

export interface FairNews {
  id: string;
  fair_id: string;
  news_type: string;
  title: string;
  summary: string;
  image_url?: string | null;
  published_at: string;
  source?: string;
  external_url?: string | null;
  estado_id?: string | null;
  municipio_id?: string | null;
  edo_bandera?: string | null;
}

export interface FairAliado {
  id: string;
  fair_id: string;
  estado_id?: string | null;
  municipio_id?: string | null;
  edo_bandera?: string | null;
  tipo: 'evento' | 'empresa' | 'producto' | 'servicio';
  categoria: string;
  category_id?: string | null;
  plan_id?: string | null;
  plan_slug?: PlanSlug;
  sponsor_id?: string | null;
  nombre: string;
  resumen: string;
  resumen_i18n?: I18nMap;
  logo_url?: string | null;
  poster_url?: string | null;
  whatsapp?: string | null;
  telefono?: string | null;
  email?: string | null;
  red_social?: string | null;
  instagram_cta?: string | null;
  tiktok_cta?: string | null;
  pagina_cta?: string | null;
  correo_cta?: string | null;
  direccion?: string | null;
  maps_url?: string | null;
  horario?: string | null;
  imagen_referencial?: string | null;
  di_guiski_url?: string | null;
  approval_status?: 'pendiente' | 'aprobado';
  is_featured: boolean;
}

export interface DiGuiskiTrendingItem {
  id: string;
  fair_id: string;
  title: string;
  title_i18n: I18nMap;
  category: 'filtro' | 'marco' | 'imprimible';
  image_url?: string | null;
  di_guiski_url: string;
  sort_order: number;
}

export interface Venue {
  id: string;
  fair_id: string;
  expo_id?: string | null;
  code: string;
  name: string;
  name_i18n: I18nMap;
  summary: string;
  summary_i18n: I18nMap;
  address: string;
  sort_order: number;
}

export interface Stand {
  id: string;
  fair_id: string;
  expo_id?: string | null;
  venue_id: string;
  plan_id: string;
  plan_slug?: PlanSlug;
  owner_user_id?: string | null;
  code: string;
  stand_number: string;
  stand_type: 'producto' | 'servicio';
  category: string;
  category_id?: string | null;
  sponsor_id?: string | null;
  approval_status?: 'pendiente' | 'aprobado';
  name: string;
  summary: string;
  summary_i18n: I18nMap;
  phone?: string;
  whatsapp?: string;
  email?: string;
  social_1?: string;
  social_2?: string;
  instagram_cta?: string | null;
  tiktok_cta?: string | null;
  pagina_cta?: string | null;
  correo_cta?: string | null;
  logo_url?: string | null;
  imagen_referencial?: string | null;
  catalog_pdf_url?: string;
  catalog_highlights?: string;
  di_guiski_url?: string;
  travelfest_url?: string;
  is_featured: boolean;
}

export const EVENT_ENTRY_TYPES = [
  'Entrada Libre',
  'Entrada Paga',
  'Invitación',
  'Solo Miembros',
] as const;

export type EventEntryType = (typeof EVENT_ENTRY_TYPES)[number];

export interface FairEvent {
  id: string;
  fair_id: string;
  expo_id?: string | null;
  venue_id: string;
  code: string;
  category: 'artistico' | 'deportivo' | 'cultural';
  event_type: string;
  tipo_entrada?: EventEntryType | string | null;
  name: string;
  name_i18n: I18nMap;
  summary: string;
  summary_i18n: I18nMap;
  starts_at: string;
  ends_at?: string | null;
  estado_id?: string | null;
  municipio_id?: string | null;
  location_detail: string;
  maps_url?: string | null;
  whatsapp?: string | null;
  instagram_cta?: string | null;
  tiktok_cta?: string | null;
  pagina_cta?: string | null;
  correo_cta?: string | null;
  es_oficial?: boolean;
  approval_status?: 'pendiente' | 'aprobado';
  creator_visitor_uuid?: string | null;
  logo_url?: string | null;
  imagen_referencial?: string | null;
  di_guiski_url?: string;
  travelfest_url?: string;
}

export interface Raffle {
  id: string;
  fair_id: string;
  expo_id?: string | null;
  stand_id: string | null;
  title: string;
  title_i18n: I18nMap;
  description: string;
  prize: string;
  draw_date: string;
  responsible_type: 'app' | 'feria' | 'stand';
  is_active: boolean;
}

export interface FairCatalog {
  fair: Fair;
  fairs: Fair[];
  estados: EstadoVe[];
  municipios: MunicipioVe[];
  categories: CategoriaProductoServicio[];
  deporteCategories: DeporteCategoria[];
  espectaculoCategories: EspectaculoCategoria[];
  sponsors: Sponsor[];
  expos: FairExpo[];
  plans: Plan[];
  venues: Venue[];
  stands: Stand[];
  events: FairEvent[];
  raffles: Raffle[];
  news: FairNews[];
  aliados: FairAliado[];
  diGuiskiTrending: DiGuiskiTrendingItem[];
  cachedAt: string;
}

export interface ContactCard {
  full_name: string;
  whatsapp: string;
  email?: string;
  company?: string;
  role?: string;
}

export interface VisitorProfile {
  visitor_uuid: string;
  full_name: string;
  whatsapp: string;
  company?: string;
  preferred_lang: Language;
  personal_card?: ContactCard;
  business_card?: ContactCard;
}

export interface FavoriteStand {
  stand_id: string;
  fair_id: string;
  expo_id?: string | null;
  stand_name: string;
  stand_number: string;
  created_at: string;
}

export interface StandLead {
  client_event_id: string;
  fair_id: string;
  stand_id: string;
  stand_name?: string;
  visitor_uuid: string;
  visitor_name: string;
  visitor_whatsapp: string;
  visitor_company?: string;
  notes?: string;
  lead_type: 'b2c' | 'b2b';
  created_at: string;
  synced?: boolean;
}

export interface RaffleTicket {
  client_event_id: string;
  raffle_id: string;
  raffle_title?: string;
  stand_id: string | null;
  visitor_uuid: string;
  visitor_name: string;
  visitor_whatsapp: string;
  ticket_code: string;
  created_at: string;
  synced?: boolean;
}

export interface VisitorNote {
  client_event_id: string;
  fair_id: string;
  expo_id?: string | null;
  stand_id: string;
  stand_name: string;
  visitor_uuid: string;
  note_text: string;
  photo_data_url?: string;
  created_at: string;
  synced?: boolean;
}

export type SyncQueueItem =
  | { id: string; type: 'lead'; payload: StandLead; createdAt: string }
  | { id: string; type: 'ticket'; payload: RaffleTicket; createdAt: string }
  | { id: string; type: 'note'; payload: VisitorNote; createdAt: string }
  | {
      id: string;
      type: 'scan';
      payload: { client_event_id: string; fair_id: string; stand_id: string; visitor_uuid: string; scanned_at: string };
      createdAt: string;
    };
