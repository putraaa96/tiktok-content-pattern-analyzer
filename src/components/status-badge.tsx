export function StatusBadge({ status }: { status: string }) {
  const tone = ["COMPLETED","QUICK_COMPLETED","active","ready","completed","valid"].includes(status) ? "green" : ["FAILED","failed","invalid"].includes(status) ? "red" : "yellow";
  return <span className={`badge ${tone}`}>{status.replaceAll("_", " ")}</span>;
}
