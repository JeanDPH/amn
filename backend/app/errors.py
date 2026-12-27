class ErrorValidacion(Exception):
    """Datos de entrada inválidos (se responde 422)."""


class ErrorConflicto(Exception):
    """Choque con un recurso existente (se responde 409)."""


class ErrorNoEncontrado(Exception):
    """El recurso solicitado no existe (se responde 404)."""
