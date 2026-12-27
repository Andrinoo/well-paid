export const PARTY = {
  slug: "rebecca",
  childFirstName: "Rebecca",
  childFullName: "Rebecca Draeger Cabral",
  themeLabel: "Um dia de bailarina com Rebecca",
  hostLine: "Com carinho, a família da Rebecca",
  dateLabel: "Data a confirmar",
  timeLabel: "Horário a confirmar",
  placeName: "Local a confirmar",
  placeAddress: "",
  mapsUrl: "",
  videoSrc: "/convite/convite.mp4",
  posterSrc: "/convite/fundo.jpg?v=2",
  backgroundSrc: "/convite/fundo.jpg?v=2",
  publicPath: "/convite",
  publicUrl: "https://wellpaid.com.br/convite",
  sharePath: "/convite/enviar",
  confirmYesMessage:
    "Olaaa, fico feliz que você confirmou. Nos vemos no meu aniversário, com todo amor e carinho.",
  confirmNoMessage: "Obrigada por avisar. A Rebecca recebeu o seu recado com carinho.",
} as const;

export function inviteUrl(guestName?: string): string {
  const url = new URL(PARTY.publicUrl);
  const name = guestName?.trim();
  if (name) url.searchParams.set("para", name);
  return url.toString();
}

export function inviteShareText(guestName?: string): string {
  const name = guestName?.trim();
  const greeting = name ? `Oi, ${name}!` : "Oi!";
  return `${greeting} A Rebecca preparou um convite de bailarina para o aniversário dela. Abre o link para ver e confirmar presença.\n\n${inviteUrl(name)}`;
}

export function whatsappInviteLink(guestName?: string): string {
  return `https://wa.me/?text=${encodeURIComponent(inviteShareText(guestName))}`;
}
