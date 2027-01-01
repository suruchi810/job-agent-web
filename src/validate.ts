// Checks for the login and signup forms. Each function returns an error message, or '' if the value is fine.
// The backend repeats the signup rules (job-agent/api.py), because anyone can call it without this website.

const WRONG_DOMAINS: Record<string, string> = {
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'yahoo.co': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'outlook.co': 'outlook.com',
  'outlook.con': 'outlook.com',
}

export function checkName(name: string) {
  const letters = name.match(/\p{L}/gu) ?? []
  if (!name.trim()) return 'Enter your full name.'
  // \p{L} and \p{M} are letters and vowel signs of every language, so Hindi names work too.
  if (!/^[\p{L}\p{M}\s.'’-]+$/u.test(name)) return 'Use only letters in your name, no numbers or symbols.'
  if (letters.length < 2) return 'The name needs at least 2 letters.'
  return ''
}

export function checkEmail(email: string) {
  const value = email.trim().toLowerCase()
  if (!value) return 'Enter your email address.'
  if (!/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)*\.[^@\s.]{2,}$/.test(value)) return 'Enter a valid email, like name@example.com.'
  return ''
}

export function checkNewEmail(email: string) {
  const suggestion = WRONG_DOMAINS[email.trim().toLowerCase().split('@')[1]]
  return checkEmail(email) || (suggestion ? `Did you mean @${suggestion}? Check the spelling.` : '')
}

export function checkNewPassword(password: string) {
  if (!password) return 'Enter a password.'
  if (password.length < 8) return 'The password needs at least 8 characters.'
  if (!/\p{L}/u.test(password) || !/[0-9]/.test(password)) return 'Use at least one letter and one number.'
  return ''
}

export function checkRepeated(repeated: string, password: string) {
  if (!repeated) return 'Enter the password again.'
  return repeated === password ? '' : 'The two passwords are not the same.'
}

export const MAX_LOCATIONS = 5

export function checkLocation(text: string, places: string[]) {
  const place = text.trim().replace(/\s+/g, ' ')
  if (place.length < 2 || !/^[a-z .'-]+$/i.test(place)) return 'Write the place in English letters, like Raipur.'
  if (places.some((other) => other.toLowerCase() === place.toLowerCase())) return `${place} is already in the list.`
  return ''
}
