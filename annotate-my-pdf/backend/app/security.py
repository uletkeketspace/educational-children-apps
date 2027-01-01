"""Keep other websites and other people on the network out of the local app."""

import ipaddress
import secrets
import threading
import time
from urllib.parse import urlsplit

from fastapi import Request
from fastapi.responses import JSONResponse

COOKIE = "annotate_session"
MAX_ATTEMPTS = 5
LOCK_SECONDS = 60


def _is_loopback(host: str) -> bool:
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return host == "localhost"
    mapped = getattr(address, "ipv4_mapped", None)
    return (mapped or address).is_loopback


def _is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


class Pairing:
    """Lets a phone on the same Wi-Fi in with the PIN shown on the computer."""

    def __init__(self, pin: str | None):
        self._pin = pin
        self._sessions: set[str] = set()
        self._failures = 0
        self._locked_until = 0.0
        self._lock = threading.Lock()

    def try_pin(self, pin: str) -> tuple[str | None, str | None]:
        """Return (session, error)."""
        with self._lock:
            if self._pin is None:
                return None, "Phone access is off. Start the app with --phone."
            if time.monotonic() < self._locked_until:
                return None, "Too many wrong PINs. Wait one minute and try again."
            if not secrets.compare_digest(pin.encode(), self._pin.encode()):
                self._failures += 1
                if self._failures >= MAX_ATTEMPTS:
                    self._failures = 0
                    self._locked_until = time.monotonic() + LOCK_SECONDS
                return None, "That PIN is not correct."
            self._failures = 0
            session = secrets.token_urlsafe(32)
            self._sessions.add(session)
            return session, None

    def allows(self, request: Request) -> bool:
        if request.client and _is_loopback(request.client.host):
            return True
        return request.cookies.get(COOKIE) in self._sessions


def check_request(request: Request, pairing: Pairing) -> JSONResponse | None:
    """Return an error response, or None when the request may continue."""
    try:
        target = urlsplit(f"//{request.headers.get('host', '')}")
        host, port = target.hostname or "", target.port
    except ValueError:
        return _error(400, "Bad address.")
    # A malicious site can point its own domain name at this computer, so only
    # plain addresses are accepted.
    if host != "localhost" and not _is_ip(host):
        return _error(400, "Open the app with the address shown in the terminal.")

    origin = request.headers.get("origin")
    if origin and request.method not in ("GET", "HEAD"):
        source = urlsplit(origin)
        if (source.hostname, source.port) != (host, port):
            return _error(403, "This request came from another website and was blocked.")

    path = request.url.path
    if path.startswith("/api/") and path != "/api/pair" and not pairing.allows(request):
        return _error(401, "Enter the PIN shown on your computer.")
    return None


def _error(status: int, message: str) -> JSONResponse:
    return JSONResponse({"detail": message}, status_code=status)
