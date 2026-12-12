/** Blank receipts while a page loads. */
export default function Loading() {
  return (
    <main aria-busy="true">
      <div className="p-head"><div className="pic" style={{ aspectRatio: "16/10" }}></div></div>
      <div className="slipwrap">
        <div className="glass slip skel" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      </div>
      <ul className="skel-list" aria-hidden="true">
        <li><div className="glass slip skel"><i></i><i></i><i></i><i></i></div></li>
      </ul>
    </main>
  );
}
