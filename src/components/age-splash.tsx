const MARK = "/images/custom-nation-logo.png";
const SCOPE = "/images/age-splash-scope.jpg";

export function AgeSplash({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="age-splash">
      <img className="age-splash-photo" src={SCOPE} alt="" />
      <img className="age-splash-mark" src={MARK} alt="Custom Nation — Precision Rifle Works" width={360} height={173} />
      <p className="age-splash-line">
        <span>OVER 18 ONLY</span>
        <button type="button" onClick={onEnter}>
          ENTER SITE
        </button>
      </p>
    </div>
  );
}
