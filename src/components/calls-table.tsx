import Link from "next/link";
import { ScorePill } from "./ui";
import { formatWhen } from "@/lib/format";

export function CallsTable({
  calls,
  hrefBase,
}: {
  calls: { id: string; account: string; title: string; score: number; happenedAt: Date; createdBy: { name: string } }[];
  hrefBase: string;
}) {
  return (
    <div className="table-wrap card">
      <table className="data">
        <thead>
          <tr>
            <th>Account</th>
            <th>Call</th>
            <th>When</th>
            <th>Owner</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {calls.map((call) => (
            <tr key={call.id}>
              <td>{call.account}</td>
              <td><Link href={`${hrefBase}/${call.id}`}>{call.title}</Link></td>
              <td>{formatWhen(call.happenedAt)}</td>
              <td>{call.createdBy.name}</td>
              <td><ScorePill score={call.score} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
