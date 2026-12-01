/** LeanTrade mark: a painted L in a brushed ring. */
export function Wordmark({ large = false }: { large?: boolean }) {
  return (
    <a className={`brand ${large ? "brand-lg" : ""}`} href="/" aria-label="LeanTrade home">
      <img className="brand-mark" src="/icon-l-64.png" width={large ? 40 : 28} height={large ? 40 : 28} alt="" />
      <span className="brand-word">LeanTrade</span>
    </a>
  );
}
