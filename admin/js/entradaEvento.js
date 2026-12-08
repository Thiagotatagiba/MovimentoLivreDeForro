export const TIPOS_ENTRADA = [
  "Gratuito",
  "Ingresso Online",
  "Ingresso no Local",
  "Couvert",
];
export const rotuloTipoEntrada = (valor) =>
  valor === "Cover" || valor === "Couvert" ? "Couvert Artístico" : valor;
export function estadoTipoEntrada(valor = "") {
  if (valor === "Cover") valor = "Couvert";
  return !valor || TIPOS_ENTRADA.includes(valor)
    ? { opcao: valor, outro: "" }
    : { opcao: "__outro__", outro: valor };
}
export function lerTipoEntrada(opcao, outro = "") {
  return opcao === "__outro__" ? outro : opcao;
}
