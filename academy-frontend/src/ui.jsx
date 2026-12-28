import logo from "./assets/logo-nav.webp";
export const Logo = ({ className, alt = "" }) => <img className={className} src={logo} width="168" height="168" alt={alt} />;
export const Badges = ({ list }) => (list?.length ? <p className="badges">{list.map((b) => <span className="badge" key={b}>★ {b}</span>)}</p> : null);
export const Bar = ({ pct }) => <div className="prog"><i style={{ width: `${Math.min(100, pct)}%` }} /></div>;
