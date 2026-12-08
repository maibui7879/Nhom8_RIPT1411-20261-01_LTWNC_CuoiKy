// The API uses whole seconds; Quiz forms and labels use minutes.
export function secondsToMinutes(seconds: number): number {
  return seconds / 60;
}

export function minutesToSeconds(minutes: number): number {
  return Math.round(minutes * 60);
}

const minuteFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
});

export function formatQuizDuration(seconds: number): string {
  return `${minuteFormat.format(secondsToMinutes(seconds))} phút`;
}
