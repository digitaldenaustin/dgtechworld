export function validContact(email?:string|null, phone?:string|null){
  const digits=phone?.replace(/\D/g,"").length??0;
  return !!(phone||email)
    && (!email || (email.length<=200 && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)))
    && (!phone || (phone.length<=40 && /^\+?[0-9\s().-]+$/.test(phone) && digits>=7 && digits<=15));
}
