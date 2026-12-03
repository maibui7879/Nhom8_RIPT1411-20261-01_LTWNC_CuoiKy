export interface ParsedTeacherApplication {
  specialty: string | null;
  experience: string | null;
  portfolioUrl: string | null;
  bioAndReason: string;
}

export function parseTeacherApplication(
  rawReason: string,
): ParsedTeacherApplication {
  const parts = rawReason
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);

  let specialty: string | null = null;
  let experience: string | null = null;
  let portfolioUrl: string | null = null;
  const remaining: string[] = [];

  for (const part of parts) {
    if (part.startsWith("Chuyên môn:")) {
      specialty = part.replace("Chuyên môn:", "").trim();
    } else if (part.startsWith("Kinh nghiệm:")) {
      experience = part.replace("Kinh nghiệm:", "").trim();
    } else if (part.startsWith("Portfolio:")) {
      portfolioUrl = part.replace("Portfolio:", "").trim();
    } else if (part.startsWith("Giới thiệu & Lý do:")) {
      remaining.push(part.replace("Giới thiệu & Lý do:", "").trim());
    } else {
      remaining.push(part);
    }
  }

  return {
    specialty,
    experience,
    portfolioUrl,
    bioAndReason: remaining.join("\n").trim() || rawReason,
  };
}
