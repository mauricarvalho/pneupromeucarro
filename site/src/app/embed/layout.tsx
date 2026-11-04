/** Layout dos embeds: sem header/footer do site (o layout raiz ainda aplica fontes e CSS). */
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return <div className="embed-root">{children}</div>;
}
