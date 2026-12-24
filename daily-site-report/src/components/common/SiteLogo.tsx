import logoImg from "../../assets/under-construction-logo.jpg";

// Under Construction mascot & hazard-banner emblem used in portal header and auth cards
export default function SiteLogo({ size = 46 }) {
  return (
    <img
      src={logoImg}
      alt="Under Construction logo"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        flexShrink: 0,
        display: "block",
        borderRadius: 8,
        backgroundColor: "#ffffff",
        padding: 2,
        border: "1px solid var(--color-border-strong)",
      }}
    />
  );
}
