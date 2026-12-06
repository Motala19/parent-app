export const RULES = [
  { key: 'len', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { key: 'up', label: 'One capital letter', test: (p: string) => /[A-Z]/.test(p) },
  { key: 'low', label: 'One small letter', test: (p: string) => /[a-z]/.test(p) },
  { key: 'num', label: 'One number', test: (p: string) => /[0-9]/.test(p) },
  { key: 'sym', label: 'One special character (! @ # $ %)', test: (p: string) => /[^A-Za-z0-9\s]/.test(p) },
];

export const isStrong = (p: string) => RULES.every((r) => r.test(p));