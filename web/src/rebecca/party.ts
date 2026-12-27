export const PARTY = {
  slug: "rebecca",
  childFirstName: "Rebecca",
  childFullName: "Rebecca Draeger Cabral",
  themeLabel: "Um dia de bailarina",
  hostLine: "Com carinho, a família da Rebecca",
  dateLabel: "Data a confirmar",
  timeLabel: "Horário a confirmar",
  placeName: "Local a confirmar",
  placeAddress: "",
  mapsUrl: "",
  videoSrc: "/rebecca/convite.mp4",
  posterSrc: "/rebecca/fundo.png",
  backgroundSrc: "/rebecca/fundo.png",
  publicPath: "/rebecca",
  publicUrl: "https://wellpaid.com.br/rebecca",
} as const;

export function inviteUrl(guestName?: string): string {
  const url = new URL(PARTY.publicUrl);
  const name = guestName?.trim();
  if (name) url.searchParams.set("para", name);
  return url.toString();
}

export function whatsappInviteLink(guestName?: string): string {
  const greeting = guestName?.trim()
    ? `Oi, ${guestName.trim()}! A Rebecca te convidou para o aniversário dela.`
    : "Oi! A Rebecca te convidou para o aniversário dela.";
  const text = `${greeting}\n\nTema: bailarina.\nConfirma presença neste link:\n${inviteUrl(guestName)}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
