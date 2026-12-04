// src/utils/item.ts
// What the site shows of a catalog item (#124), for both kinds, and of each
// stone an Achala carries in its metadata (properties.uminas, #144).
import { CATALOG_URL } from "../config";
import { CatalogEvent, CatalogItem, Media, MediaCopies, Price } from "../types/catalog";
import { MetadataFile, MountingMaterial, StoneRecord } from "../types/metadata";
import { ipfsToGatewayUrl } from "./chainLinks";

/** What the photo, document and attribute helpers read: an item's metadata, or one stone of an Achala. */
type Described = Pick<StoneRecord, "image" | "files" | "attributes">;
type Source = { metadata: Described } | Described;
const recordOf = (source: Source): Described => ("metadata" in source ? source.metadata : source);

/** The value of an attribute as text, or undefined when absent or empty. */
export function attribute(source: Source, trait: string): string | undefined {
  const value = recordOf(source).attributes.find((a) => a.trait_type === trait)?.value;
  return value === undefined || value === "" ? undefined : String(value);
}

/** The heading: an Umiña's stone type, an Achala's piece type. */
export function title(item: CatalogItem): string {
  if (item.kind === "achala") {
    return attribute(item, "Piece Type") ?? item.metadata.properties.piece_type;
  }
  return attribute(item, "Stone Type") ?? item.metadata.properties.stone_type;
}

/** An Achala's stones, each in full (#144); none for an Umiña. */
export function stones(item: CatalogItem): StoneRecord[] {
  return item.kind === "achala" ? item.metadata.properties.uminas : [];
}

/** A stone's type as shown: its Stone Type attribute, or its stone_type. */
const typeOf = (stone: StoneRecord) => attribute(stone, "Stone Type") ?? stone.properties.stone_type;

/** The stone types an item is made of, each once: its own, or those of an Achala's stones. */
export function stoneTypes(item: CatalogItem): string[] {
  return item.kind === "achala" ? [...new Set(stones(item).map(typeOf))] : [title(item)];
}

/** How many stones an Achala holds, a group counting as its count; 0 for an Umiña. */
export function stoneCount(item: CatalogItem): number {
  return stones(item).reduce((n, s) => n + (s.properties.count ?? 1), 0);
}

/** The names of an Achala's stones, e.g. "Gold", "Chrysocolla × 12"; empty for an Umiña. */
export function stoneNames(item: CatalogItem): string[] {
  return stones(item).map((s) => s.name || typeOf(s));
}

/** A stone's weight as shown: its Weight, or a group's Total Weight. */
export function stoneWeight(stone: StoneRecord): string | undefined {
  return attribute(stone, "Weight") ?? attribute(stone, "Total Weight");
}

/** An Achala's mounting materials as shown, e.g. "Gold 18k, 4.2 g"; empty for an Umiña. */
export function mountingMaterials(item: CatalogItem): string[] {
  const materials: MountingMaterial[] =
    item.kind === "achala" ? item.metadata.properties.mounting_materials ?? [] : [];
  return materials.map((m) => {
    const name = [m.type.charAt(0).toUpperCase() + m.type.slice(1), m.fineness].filter(Boolean).join(" ");
    return m.weight_g ? `${name}, ${m.weight_g} g` : name;
  });
}

// media paths are relative to catalog.json: "media/<cid>/thumb.webp" → "./data/media/<cid>/thumb.webp"
const CATALOG_FOLDER = CATALOG_URL.replace(/[^/]*$/, "");

/**
 * The main photo: the site's copy of that size when the catalog has one
 * (umina-achala-chain#45), the original through the IPFS gateway otherwise.
 */
export function imageUrl(
  source: Source,
  size: keyof MediaCopies = "display",
  media: Media = {},
): string {
  return photoUrl(recordOf(source).image, size, media);
}

/** One photo's URL at a size: the site's copy when the catalog has one, the gateway otherwise. */
function photoUrl(uri: string, size: keyof MediaCopies, media: Media): string {
  const copies = media[uri];
  return copies && "thumb" in copies ? CATALOG_FOLDER + copies[size] : ipfsToGatewayUrl(uri);
}

/**
 * A 3D model's or PDF document's URL: the site's copy when the catalog has
 * one (umina-achala-chain#46), the IPFS gateway otherwise.
 */
export function fileUrl(uri: string, media: Media = {}): string {
  const copy = media[uri];
  return copy && "file" in copy ? CATALOG_FOLDER + copy.file : ipfsToGatewayUrl(uri);
}

const isImage = (f: MetadataFile) => f.type.startsWith("image/");

export interface Photo {
  uri: string; // ipfs://
  thumb: string; // URL of the thumbnail, for the gallery's row
  display: string; // URL of the display copy, for the large photo
  description: string; // the file's description; empty for the main photo
}

/**
 * Every photo of an item (#130): the main one (`image`), then the image
 * files in metadata order, each once, with the site's copies when the catalog
 * has them (umina-achala-chain#45) and the IPFS gateway otherwise. The mint
 * puts the main photo only in `image` and the other photos in `files`
 * (umina-achala-chain#42).
 */
export function photos(source: Source, media: Media = {}): Photo[] {
  const { image, files } = recordOf(source);
  const described = new Map<string, string>();
  described.set(image, "");
  for (const f of files.filter((f) => isImage(f))) {
    if (!described.has(f.uri)) described.set(f.uri, f.metadata?.description ?? "");
  }
  return [...described].map(([uri, description]) => ({
    uri,
    thumb: photoUrl(uri, "thumb", media),
    display: photoUrl(uri, "display", media),
    description,
  }));
}

export interface Model {
  uri: string; // ipfs://
  url: string; // the site's copy (data/media/<cid>/model.glb), or the gateway
  description: string;
}

/**
 * The item's 3D model (#119): the first file of type model/gltf-binary, from
 * the site's copy when the catalog has one (umina-achala-chain#46), or
 * undefined when it has none.
 */
export function model(source: Source, media: Media = {}): Model | undefined {
  const file = recordOf(source).files.find((f) => f.type === "model/gltf-binary");
  return file && { uri: file.uri, url: fileUrl(file.uri, media), description: file.metadata?.description ?? "" };
}

export interface Document {
  uri: string; // ipfs://
  url: string; // the site's copy, or the gateway
  type: string;
  description: string;
}

/**
 * The documents: PDFs (receipts, permits, certificates) and 3D models, each
 * from the site's copy when the catalog has one, the gateway otherwise.
 */
export function documents(source: Source, media: Media = {}): Document[] {
  return recordOf(source).files
    .filter((f) => !isImage(f))
    .map((f) => ({
      uri: f.uri,
      url: fileUrl(f.uri, media),
      type: f.type,
      description: f.metadata?.description ?? "",
    }));
}

/** The item ID an event names: its umina_id or achala_id. */
const itemIdOf = (event: CatalogEvent["event"]) => event.umina_id ?? event.achala_id;

/**
 * The item's own latest COMPLIANCE event on the provenance topic, if it has
 * one with a consensus timestamp, matched by its item ID. An Achala's stones
 * have no COMPLIANCE events of their own: the Achala's covers the piece.
 */
export function complianceEvent(item: CatalogItem): CatalogEvent | undefined {
  return item.events
    .filter(
      (e) =>
        e.event.event === "COMPLIANCE" &&
        itemIdOf(e.event) === item.item_id &&
        e.consensus_timestamp,
    )
    .at(-1);
}

/** The price as shown, e.g. "45 HBAR". */
export const formatPrice = (price: Price) => `${price.amount} ${price.currency}`;
