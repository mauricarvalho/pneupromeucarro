"use client";
import { useState, type ReactNode } from "react";

/** Grade de marcas com "ver todas": mostra as primeiras N e expande no lugar (sem sair da home). */
export default function BrandTiles({ tiles, initial = 5, total }: { tiles: ReactNode[]; initial?: number; total: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? tiles : tiles.slice(0, initial);
  return (
    <>
      <ul className="btiles">{shown.map((t, i) => <li key={i}>{t}</li>)}</ul>
      {tiles.length > initial ? (
        <div style={{ display: "flex", justifyContent: "center", marginTop: 10 }}>
          <button type="button" className="go small ghost" onClick={() => setAll((x) => !x)}>{all ? "mostrar menos" : `ver todas as ${total} marcas`}</button>
        </div>
      ) : null}
    </>
  );
}
