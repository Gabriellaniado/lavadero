export function normalizarTelefono(entrada: string): string | null {
  const recortada = entrada.trim();
  let digitos = entrada.replace(/\D/g, "");

  if (recortada.startsWith("+") && !digitos.startsWith("54")) {
    if (
      !/^\+[\d\s.()-]+$/.test(recortada) ||
      digitos.length < 8 ||
      digitos.length > 15 ||
      digitos.startsWith("0")
    ) {
      return null;
    }

    return digitos;
  }

  if (digitos.startsWith("549")) {
    digitos = digitos.slice(3);
  } else if (digitos.startsWith("54")) {
    digitos = digitos.slice(2);
  } else if (digitos.startsWith("0")) {
    digitos = digitos.slice(1);
  }

  if (digitos.length === 12) {
    if (digitos.startsWith("1115")) {
      digitos = digitos.slice(0, 2) + digitos.slice(4);
    } else if (digitos.slice(3, 5) === "15") {
      digitos = digitos.slice(0, 3) + digitos.slice(5);
    } else if (digitos.slice(4, 6) === "15") {
      digitos = digitos.slice(0, 4) + digitos.slice(6);
    }
  }

  if (
    digitos.length !== 10 ||
    !(
      digitos.startsWith("11") ||
      digitos.startsWith("2") ||
      digitos.startsWith("3")
    )
  ) {
    return null;
  }

  return `549${digitos}`;
}
