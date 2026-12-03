import type { LearningWeakSkillsData } from "@/lib/contracts/learning";
import { reportNumber, reportPercent } from "./reports.utils";

export function WeakSkills({ data }: { data: LearningWeakSkillsData }) {
  if (!data.skills.length)
    return (
      <p className="learning-reports-empty-inline">
        {data.enrolledCount
          ? "Chưa ghi nhận kỹ năng yếu từ các kết quả đủ bằng chứng."
          : "Chưa có học viên để tổng hợp kỹ năng."}
      </p>
    );
  return (
    <div className="learning-reports-table-scroll">
      <table>
        <caption className="sr-only">
          Tỷ lệ kỹ năng yếu theo bằng chứng đánh giá
        </caption>
        <thead>
          <tr>
            <th>Kỹ năng</th>
            <th className="numeric">Có đủ bằng chứng</th>
            <th className="numeric">Cần cải thiện</th>
            <th className="numeric">Tỷ lệ</th>
          </tr>
        </thead>
        <tbody>
          {data.skills.map((skill) => (
            <tr key={skill.skillId}>
              <th scope="row">{skill.skillName}</th>
              <td className="numeric">
                {reportNumber(skill.assessedLearnerCount)}
              </td>
              <td className="numeric">
                {reportNumber(skill.weakLearnerCount)}
              </td>
              <td className="numeric">
                {reportPercent(skill.weakRatePercent)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
