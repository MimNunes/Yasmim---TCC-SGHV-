namespace VetCareApi.Utils;

public static class Documentos
{
    public static string SomenteDigitos(string? valor) =>
        string.IsNullOrEmpty(valor) ? string.Empty : new string(valor.Where(char.IsDigit).ToArray());

    // Aceita CPF com ou sem máscara. Rejeita sequências repetidas (111.111.111-11), que passam no cálculo.
    public static bool CpfValido(string? cpf)
    {
        var digitos = SomenteDigitos(cpf);
        if (digitos.Length != 11 || digitos.Distinct().Count() == 1) return false;

        var numeros = digitos.Select(c => c - '0').ToArray();
        return numeros[9] == DigitoVerificador(numeros, 9) && numeros[10] == DigitoVerificador(numeros, 10);
    }

    private static int DigitoVerificador(int[] numeros, int posicao)
    {
        var soma = 0;
        for (var i = 0; i < posicao; i++)
            soma += numeros[i] * (posicao + 1 - i);
        var resto = soma * 10 % 11;
        return resto == 10 ? 0 : resto;
    }
}
