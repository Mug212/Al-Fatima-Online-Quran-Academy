export const Badges = ({ list }) => (list?.length ? <p className="badges">{list.map((b) => <span className="badge" key={b}>★ {b}</span>)}</p> : null);
export const Bar = ({ pct }) => <div className="prog"><i style={{ width: `${Math.min(100, pct)}%` }} /></div>;
