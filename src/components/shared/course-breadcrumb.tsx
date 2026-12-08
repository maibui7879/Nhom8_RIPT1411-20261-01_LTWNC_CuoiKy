import Link from "next/link";
import { BookOpen, FileText, Layers } from "lucide-react";

type Location = { title: string; href?: string };

export function CourseBreadcrumb({
  course,
  chapter,
  lesson,
}: {
  course: Location;
  chapter?: Location;
  lesson?: Location;
}) {
  const entries = [
    { label: "Khóa", value: course, icon: BookOpen },
    { label: "Chương", value: chapter, icon: Layers },
    { label: "Bài", value: lesson, icon: FileText },
  ];
  return (
    <nav className="course-breadcrumb" aria-label="Vị trí trong khóa học">
      <ol>
        {entries.map(
          ({ label, value, icon: Icon }) =>
            value && (
              <li key={label}>
                <Icon size={15} aria-hidden="true" />
                <span className="course-breadcrumb-label">{label}:</span>
                {value.href ? (
                  <Link href={value.href}>{value.title}</Link>
                ) : (
                  <span className="course-breadcrumb-value">{value.title}</span>
                )}
              </li>
            ),
        )}
      </ol>
    </nav>
  );
}
