// src/types/catalog.ts
// catalog.json exactly as schema/catalog-schema.json describes it (a copy of
// umina-achala-chain/schema; #124). The catalog is built from the chain by
// umina-achala-chain#44 and holds only what UA has for sale.
import { AchalaMetadata, UminaMetadata } from "./metadata";

/** Where the catalog was read from, and how far each topic was read. */
export interface CatalogSource {
  mirror: string;
  ipfs_gateway: string;
  umina_token_id: string;
  achala_token_id: string;
  provenance_topic: string;
  display_topic: string;
  treasury_id: string;
  provenance_seq: number;
  display_seq: number;
}

/** A provenance event about the NFT (MINT, COMPLIANCE, …), as on the topic. */
export interface CatalogEvent {
  seq: number;
  consensus_timestamp: string | null;
  event: { event: string; [key: string]: unknown };
}

/** The asking price from the item's latest LISTED display event. */
export interface Price {
  amount: string; // decimal, e.g. "45"
  currency: "HBAR";
  listed_seq: number;
  listed_at: string;
}

/** One NFT for sale. An Achala's stones are in its metadata (properties.uminas, #144). */
interface Nft<M> {
  item_id: string; // UMINA-… or ACHALA-…, the umina_id or achala_id of its MINT
  token_id: string;
  serial: number;
  metadata_cid: string;
  metadata: M;
  events: CatalogEvent[];
  price: Price;
}

export interface UminaItem extends Nft<UminaMetadata> {
  kind: "umina";
}

export interface AchalaItem extends Nft<AchalaMetadata> {
  kind: "achala";
}

export type CatalogItem = UminaItem | AchalaItem;

/** The site's copies of one photo, WebP, relative to catalog.json (umina-achala-chain#45). */
export interface MediaCopies {
  thumb: string; // for the cards, about 400 px
  display: string; // for the detail view, about 1080 px
}

/** The site's copy of one 3D model or PDF document, unchanged (umina-achala-chain#46). */
export interface MediaFile {
  file: string; // media/<cid>/model.glb or media/<cid>/document.pdf
}

/**
 * Each file's ipfs:// URI to its copies: a photo's two, a model's or
 * document's one. A file with no entry is loaded through the gateway.
 */
export type Media = Record<string, MediaCopies | MediaFile>;

export interface Catalog {
  schema_version: 2;
  network: "testnet" | "mainnet";
  built_at: string;
  source: CatalogSource;
  items: CatalogItem[];
  media?: Media; // absent in a catalog built before umina-achala-chain#45
}
