export const ADMIN_EMAIL = "geymerson.camara2015@gmail.com";

export function isAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}
