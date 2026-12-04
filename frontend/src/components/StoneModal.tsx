// src/components/StoneModal.tsx
import React, { useEffect, useId, useMemo, useState } from "react";
import { CatalogItem, Media } from "../types/catalog";
import {
  complianceEvent,
  documents,
  formatPrice,
  imageUrl,
  model,
  mountingMaterials,
  photos,
  stones,
  stoneWeight,
  title,
} from "../utils/item";
import Gallery from "./Gallery";
import styles from "./StoneModal.module.css";
import { useTranslation } from "react-i18next";
import { hashscanNftUrl, hashscanTopicUrl, hashscanMessageUrl } from "../utils/chainLinks";

interface StoneModalProps {
  open: CatalogItem | null;
  setOpen: (item: CatalogItem | null) => void;
  /** The Buy button: buy this item (#58); no button without it. */
  onBuy?: (item: CatalogItem) => void;
  /** The catalog's copies of photos and documents; without them, they load through the gateway. */
  media?: Media;
}

// shown as the heading, or not at all
const HIDDEN_TRAITS = ["HS Code", "Stone Type", "Piece Type"];
// an Achala's: shown from its mounting materials and its stones (#144)
const ACHALA_TRAITS = ["Mounting", "Stones"];

const ExternalIcon = () => (
  <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M6 3H3v10h10v-3M9 2h5v5M14 2 7 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

const PdfIcon = () => (
  <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3M5.5 8.5h5M5.5 11h5" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

interface NewTabLinkProps {
  href: string;
  /** the id of the hidden "opens in a new tab" text */
  describedBy: string;
  className: string;
  pdf?: boolean;
  children: React.ReactNode;
}

/** A link that opens in a new tab, marked ↗ and announced as such (#132). */
const NewTabLink: React.FC<NewTabLinkProps> = ({ href, describedBy, className, pdf, children }) => (
  <a
    className={className}
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-describedby={describedBy}
  >
    {pdf && <PdfIcon />}
    <span>{children}</span>
    <ExternalIcon />
  </a>
);

const StoneModal: React.FC<StoneModalProps> = ({ open, setOpen, onBuy, media }) => {
  const { t } = useTranslation();
  const gallery = useMemo(() => (open ? photos(open, media) : []), [open, media]);
  // the 3D model is the last tile, after the photos (#119)
  const stoneModel = useMemo(() => (open ? model(open, media) : undefined), [open, media]);
  const tiles = gallery.length + (stoneModel ? 1 : 0);
  const [selected, setSelected] = useState(0);
  const newTabId = useId();

  // each item opens on its first photo
  useEffect(() => setSelected(0), [open]);

  // Escape closes; left / right step through the photos and the 3D tile (#130, #119)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
      } else if (tiles > 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        const step = e.key === "ArrowRight" ? 1 : -1;
        setSelected((i) => (i + step + tiles) % tiles);
      }
    };

    if (open) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, setOpen, tiles]);

  if (!open) return null;

  // the item's own compliance record; the whole topic when it has none
  const compliance = complianceEvent(open);
  const topic = open.metadata.properties.hcs_compliance_topic;
  // the item's own PDFs, in metadata order (#132); each stone of an Achala lists its own
  const pdfs = documents(open, media).filter((d) => d.type === "application/pdf");
  const hidden = open.kind === "achala" ? [...HIDDEN_TRAITS, ...ACHALA_TRAITS] : HIDDEN_TRAITS;
  const mounting = mountingMaterials(open);
  const pieceStones = stones(open);

  const complianceUrl = compliance?.consensus_timestamp
    ? hashscanMessageUrl(compliance.consensus_timestamp)
    : topic && hashscanTopicUrl(topic);

  return (
    <div className={styles.modal} onClick={() => setOpen(null)}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>{title(open)}</h2>
          <button className={styles.close} onClick={() => setOpen(null)}>×</button>
        </div>
        <div className={styles.modalBody}>
          <Gallery
            photos={gallery}
            model={stoneModel}
            selected={selected}
            setSelected={setSelected}
            name={open.metadata.name}
          />
          <div>
            <div className={styles.buyRow}>
              <p className={styles.price}>
                {t("modal.price")} {formatPrice(open.price)}
              </p>
              {onBuy && (
                <button className={styles.buy} onClick={() => onBuy(open)}>
                  {t("modal.buy")}
                </button>
              )}
            </div>
            <div className={styles.attributeList}>
              <dl>
                {mounting.length > 0 && (
                  <div className={styles.traitType}>
                    <dt>{t("modal.mounting")}</dt>
                    <dd>{mounting.join("; ")}</dd>
                  </div>
                )}
                {open.metadata.attributes
                  .filter((attr) => !hidden.includes(attr.trait_type) && attr.value !== "")
                  .map((attr) => (
                    <div className={styles.traitType} key={attr.trait_type}>
                      <dt>{attr.trait_type}</dt>
                      <dd>{String(attr.value)}</dd>
                    </div>
                  ))}
              </dl>
            </div>
            <span id={newTabId} hidden>
              {t("modal.newTab")}
            </span>
            {pdfs.length > 0 && (
              <section className={styles.section}>
                <h3>{t("modal.documents")}</h3>
                <ul className={styles.linkList}>
                  {pdfs.map((doc, i) => (
                    <li key={doc.uri}>
                      <NewTabLink href={doc.url} describedBy={newTabId} className={styles.linkButton} pdf>
                        {doc.description || t("modal.documentN", { n: i + 1 })}
                      </NewTabLink>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {pieceStones.length > 0 && (
              <section className={`${styles.section} ${styles.stones}`}>
                <h3>{t("modal.stonesInPiece")}</h3>
                <ul>
                  {pieceStones.map((stone, i) => {
                    const weight = stoneWeight(stone);
                    const stonePdfs = documents(stone, media).filter((d) => d.type === "application/pdf");
                    return (
                      <li key={`${stone.properties.umina_id}-${i}`} className={styles.stone}>
                        <img src={imageUrl(stone, "thumb", media)} alt="" className={styles.stoneThumb} />
                        <div>
                          <p className={styles.stoneName}>
                            {stone.name}
                            {weight && <> · {weight}</>}
                          </p>
                          {stonePdfs.length > 0 && (
                            <ul className={styles.stoneDocs}>
                              {stonePdfs.map((doc, n) => (
                                <li key={doc.uri}>
                                  <NewTabLink href={doc.url} describedBy={newTabId} className={styles.inlineLink} pdf>
                                    {doc.description || t("modal.documentN", { n: n + 1 })}
                                  </NewTabLink>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            <section className={styles.section}>
              <h3>{t("modal.chainRecord")}</h3>
              <ul className={styles.linkList}>
                <li>
                  <NewTabLink
                    href={hashscanNftUrl(open.token_id, open.serial)}
                    describedBy={newTabId}
                    className={styles.linkButton}
                  >
                    {t("modal.viewHashscan")}
                  </NewTabLink>
                </li>
                {complianceUrl && (
                  <li>
                    <NewTabLink href={complianceUrl} describedBy={newTabId} className={styles.linkButton}>
                      {t("modal.viewCompliance")}
                    </NewTabLink>
                  </li>
                )}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StoneModal;
