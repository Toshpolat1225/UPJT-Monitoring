/** Mahalliy (Toshkent) sana YYYY-MM-DD; toISOString UTC kunini beradi va sanani surib yuboradi. */
export const localDate = (date: Date = new Date()): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};
