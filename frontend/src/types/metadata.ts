// src/types/metadata.ts
// HIP-412 metadata of a minted Umiña (stone) and Achala (jewelry), written by
// hand from schema/hip412-umina-schema.json, schema/hip412-achala-schema.json
// and schema/stone-schema.json (copies of umina-achala-chain/schema; #124).
// Field names are the schema's. An Achala is one NFT that carries its stones
// in full (properties.uminas, #144).

export interface Attribute {
  trait_type: string;
  value: string | number | boolean;
}

/** One file of the NFT: a photo, a PDF document or a 3D model. */
export interface MetadataFile {
  uri: string; // ipfs://
  type: string; // MIME type
  is_default_file?: boolean;
  checksum?: string; // SHA-256 of the pinned file
  metadata?: { description?: string; [key: string]: unknown };
}

/** The fields every HIP-412 file of UA has. */
interface Hip412<P> {
  name: string;
  creator: string;
  description: string;
  image: string; // ipfs://
  type?: string; // MIME type of image
  format: string;
  metadata_version: string;
  properties: P;
  files: MetadataFile[];
  attributes: Attribute[];
}

export interface ExportStatus {
  is_exported: boolean;
  export_timestamp?: string | null;
  export_permit_id: string;
}

/** One material of a specimen made of several, e.g. quartz with gold. */
export interface Material {
  stone_type: string;
  role: "host" | "inclusion";
  form?: "crystal" | "leaf" | "wire" | "nugget";
  weight_g?: number;
}

/** A third-party certificate of the stone's type and/or quality (umina-achala-chain#38). */
export interface Certification {
  issuer: string;
  report_no: string;
  date: string;
  verify_url?: string;
  covers: ("type" | "quality")[];
  identification?: string; // when covers includes "type"
  grade?: string; // when covers includes "quality"
  document: string; // ipfs://, one of files
}

/** A stone's properties (schema/stone-schema.json): a stand-alone Umiña's, or one entry of an Achala's uminas. */
export interface UminaProperties {
  umina_id: string;
  stone_type: string; // an id from schema/stone-types.json
  materials?: Material[];
  specimen_form: "natural" | "worked" | "crafted";
  count?: number; // a group of stones of one type, with total_carats
  total_carats?: number;
  hs_code: string;
  jurisdiction: string;
  legal_uri: string;
  vendor_name: string;
  vendor_ruc: string;
  mining_concession: string;
  reinfo_id: string;
  reinfo_status?: string;
  certifications?: Certification[];
  cod_reference?: string;
  standard_compliance?: string;
  compliance_proof_hcs?: string;
  audit_log_uri?: string;
  last_regulatory_check?: string;
  vuce_xml_hash?: string;
  sunafil_payroll_verified?: boolean;
  census_status?: string;
  sinceramiento_timestamp?: string;
  export_status?: ExportStatus;
  store_receipt_hash?: string;
  sinceramiento_status?: string;
  inei_census_id?: string;
  hcs_compliance_topic?: string;
  cut_by_id?: string;
}

export type UminaMetadata = Hip412<UminaProperties>;

/**
 * One stone of an Achala, in full: shaped like a stand-alone Umiña, but not
 * an NFT of its own. Its name is the stone type, or "Type × count" for a group.
 */
export interface StoneRecord {
  name: string;
  description?: string;
  image: string; // ipfs://
  type?: string; // MIME type of image
  properties: UminaProperties;
  files: MetadataFile[];
  attributes: Attribute[];
}

/** What the stones are mounted in or on: gold, silver, macramé, … (free text). */
export interface MountingMaterial {
  type: string;
  fineness?: string; // e.g. 18k, 950
  weight_g?: number;
  document?: string; // ipfs://, one of the Achala's files
}

export type PieceType = "ring" | "pendant" | "necklace" | "earrings" | "bracelet" | "brooch";

export interface AchalaProperties {
  achala_id: string;
  piece_type: PieceType;
  uminas: StoneRecord[];
  mounting_materials?: MountingMaterial[];
  technique: string;
  artisan_rna: string;
  hs_code: string;
  jurisdiction: string;
  legal_uri: string;
  vendor_name: string;
  vendor_ruc: string;
  compliance_proof_hcs?: string;
  hcs_compliance_topic?: string;
  audit_log_uri?: string;
  export_status?: ExportStatus;
}

export type AchalaMetadata = Hip412<AchalaProperties>;
