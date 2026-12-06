/** Transición suave entre páginas del sitio (se vuelve a montar en cada navegación). */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="wm-page">{children}</div>;
}
