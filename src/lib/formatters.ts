

'use client';

/**
 * Formata um total de minutos em uma string legível (dias, horas, minutos).
 * @param totalMinutos O total de minutos a ser formatado.
 * @returns Uma string formatada, como "2d 4h 30m" ou "Não estimado".
 */
export function formatarTempoProducao(totalMinutos: number | undefined | null): string {
  if (totalMinutos === undefined || totalMinutos === null || totalMinutos <= 0) {
    return "Não estimado";
  }

  const minutosPorDia = 8 * 60; // 8 horas de trabalho
  const dias = Math.floor(totalMinutos / minutosPorDia);
  const minutosRestantes = totalMinutos % minutosPorDia;
  const horas = Math.floor(minutosRestantes / 60);
  const minutos = minutosRestantes % 60;

  let resultado = "";
  if (dias > 0) {
    resultado += `${dias}d `;
  }
  if (horas > 0) {
    resultado += `${horas}h `;
  }
  if (minutos > 0) {
    resultado += `${minutos}m`;
  }

  return resultado.trim() || "0m";
}
