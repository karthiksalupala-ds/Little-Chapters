export function calculateAge(dateOfBirth: Date, onDate = new Date()) {
  let age = onDate.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const monthDiff = onDate.getUTCMonth() - dateOfBirth.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && onDate.getUTCDate() < dateOfBirth.getUTCDate())) age -= 1;
  return Math.max(0, age);
}

export function formatAge(dateOfBirth: Date) {
  const age = calculateAge(dateOfBirth);
  if (age === 0) {
    const today = new Date();
    const months = (today.getUTCFullYear() - dateOfBirth.getUTCFullYear()) * 12 + today.getUTCMonth() - dateOfBirth.getUTCMonth();
    if (months <= 0) return "Under 1 month";
    return `${months} month${months === 1 ? "" : "s"} old`;
  }
  return `${age} year${age === 1 ? "" : "s"} old`;
}
