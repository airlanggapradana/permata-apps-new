/**
 * Shared presentational component for generated OG/Twitter images.
 * Satori constraints: flexbox/absolute positioning only, inline styles,
 * no Tailwind classes, no grid.
 */
export function OgImage({
  title,
  description,
  logoSrc,
}: {
  title: string;
  description: string;
  logoSrc: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: "linear-gradient(135deg, #012d1d 0%, #1b4332 100%)",
        color: "#ffffff",
        padding: "64px 72px",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori requires a plain <img> */}
        <img
          src={logoSrc}
          width={72}
          height={72}
          alt=""
          style={{ borderRadius: "16px" }}
        />
        <div
          style={{
            display: "flex",
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 800,
            fontSize: "30px",
            letterSpacing: "0.08em",
          }}
        >
          PERMATA
        </div>
      </div>

      <div
        style={{
          display: "flex",
          marginTop: "64px",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontWeight: 800,
          fontSize: "62px",
          lineHeight: 1.12,
          maxWidth: "960px",
        }}
      >
        {title}
      </div>

      <div
        style={{
          display: "flex",
          marginTop: "28px",
          fontSize: "30px",
          fontWeight: 400,
          lineHeight: 1.45,
          color: "#d7e5dd",
          maxWidth: "940px",
        }}
      >
        {description}
      </div>

      <div style={{ display: "flex", flexGrow: 1 }} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          fontSize: "22px",
          fontWeight: 600,
          color: "#f5c86b",
        }}
      >
        <div style={{ display: "flex", width: "56px", height: "6px", background: "#d97706", borderRadius: "3px" }} />
        <div style={{ display: "flex" }}>Ekosistem Resiliensi &amp; PFA Ramah Anak Pascabencana</div>
      </div>
    </div>
  );
}
