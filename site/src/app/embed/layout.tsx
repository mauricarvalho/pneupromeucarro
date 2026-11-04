import EmbedResize from "./EmbedResize";

/** Layout dos embeds: sem header/footer do site (o layout raiz ainda aplica fontes e CSS).
 *  Avisa a página que incorporou qual é a altura real, para o iframe não sobrar nem cortar. */
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return <div className="embed-root">{children}<EmbedResize /></div>;
}
