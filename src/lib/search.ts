/** Qidiruvda turli apostroflar (' ʻ ’ ‘) bir xil hisoblanadi. */
export const searchKey = (value: string): string => value.toLowerCase().replace(/[\u02BB\u02BC\u2018\u2019]/g, "'");
