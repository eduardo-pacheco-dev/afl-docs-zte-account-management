/**
 * Erro de domínio da API. O campo "code" é devolvido ao cliente para que a
 * interface possa tratar cada situação (validação, conflito, não encontrado).
 */
class ApiError_ extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}
