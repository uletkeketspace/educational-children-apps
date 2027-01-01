"""Run the app: `python -m app`, or `python -m app --phone` for your Wi-Fi."""

import argparse
import os
import secrets
import socket
import threading
import webbrowser

import uvicorn

from . import config  # noqa: F401  (loads .env)


def wifi_address() -> str:
    # Connecting a UDP socket sends nothing. It only picks the network in use.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(("10.255.255.255", 1))
            return probe.getsockname()[0]
        except OSError:
            return "127.0.0.1"


def main() -> None:
    parser = argparse.ArgumentParser(prog="start.py")
    parser.add_argument("--phone", action="store_true", help="also allow devices on your Wi-Fi")
    parser.add_argument("--no-browser", action="store_true", help="do not open a browser window")
    options = parser.parse_args()
    port = int(os.environ.get("PORT", "8000"))
    address = f"http://localhost:{port}"

    os.environ.pop("ANNOTATE_PIN", None)
    print(f"\n  Annotate My PDF:  {address}")
    if options.phone:
        pin = f"{secrets.randbelow(1_000_000):06}"
        os.environ["ANNOTATE_PIN"] = pin
        print(f"  On your phone:    http://{wifi_address()}:{port}   PIN: {pin}")
        print("  Use this only on a Wi-Fi network you trust. The connection is not encrypted.")
    print("  Press Ctrl+C to stop.\n", flush=True)

    if not options.no_browser:
        threading.Timer(1.5, webbrowser.open, [address]).start()
    uvicorn.run(
        "app.main:create_app",
        factory=True,
        host="0.0.0.0" if options.phone else "127.0.0.1",
        port=port,
        proxy_headers=False,  # a caller must not be able to fake its address
        server_header=False,
        log_level="warning",
    )


if __name__ == "__main__":
    main()
