import os
import base64
import secrets
import time
import asyncio

from collections import deque
from starlette.responses import JSONResponse


class DemoSecurityMiddleware:

    def __init__(self, app):
        self.app = app
        self.username = os.getenv("DEMO_USERNAME", "cognivex")
        self.password = os.getenv("DEMO_PASSWORD", "")
        self.max_body = 52 * 1024 * 1024
        self.requests = deque()
        self.lock = asyncio.Lock()

        if len(self.password) < 16:
            raise RuntimeError("Secure demo password required")

    async def reject(self, scope, receive, send, status, message, headers=None):
        response = JSONResponse(
            {"detail": message},
            status_code=status,
            headers=headers
        )
        await response(scope, receive, send)

    async def __call__(self, scope, receive, send):

        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        headers = dict(scope.get("headers", []))

        expected = b"Basic " + base64.b64encode(
            f"{self.username}:{self.password}".encode()
        )

        supplied = headers.get(b"authorization", b"")

        if not secrets.compare_digest(supplied, expected):
            return await self.reject(
                scope, receive, send, 401,
                "Authentication required",
                {"WWW-Authenticate": 'Basic realm="Cognivex AI"'}
            )

        path = scope.get("path", "")
        method = scope["method"]

        protected = path.startswith("/api/") and (
            method not in ("GET", "HEAD", "OPTIONS")
            or path == "/api/ml/demo"
        )

        if protected:

            if self.lock.locked():
                return await self.reject(
                    scope, receive, send, 429,
                    "AI engine busy. Please try again.",
                    {"Retry-After": "10"}
                )

            async with self.lock:

                now = time.monotonic()

                while self.requests and now - self.requests[0] >= 60:
                    self.requests.popleft()

                if len(self.requests) >= 10:
                    return await self.reject(
                        scope, receive, send, 429,
                        "Rate limit exceeded",
                        {"Retry-After": "60"}
                    )

                self.requests.append(now)

                if method in ("POST", "PUT", "PATCH"):

                    try:
                        size = int(headers.get(b"content-length", b"-1"))
                    except ValueError:
                        size = -1

                    if size < 0 or b"transfer-encoding" in headers:
                        return await self.reject(
                            scope, receive, send, 411,
                            "Valid Content-Length required"
                        )

                    if size > self.max_body:
                        return await self.reject(
                            scope, receive, send, 413,
                            "Request too large"
                        )

                    body = bytearray()

                    while True:
                        message = await receive()

                        if message["type"] == "http.disconnect":
                            return

                        body.extend(message.get("body", b""))

                        if len(body) > self.max_body:
                            return await self.reject(
                                scope, receive, send, 413,
                                "Request too large"
                            )

                        if not message.get("more_body", False):
                            break

                    if len(body) != size:
                        return await self.reject(
                            scope, receive, send, 400,
                            "Invalid request size"
                        )

                    delivered = False

                    async def replay():
                        nonlocal delivered
                        if not delivered:
                            delivered = True
                            return {
                                "type": "http.request",
                                "body": bytes(body),
                                "more_body": False
                            }
                        return await receive()

                    return await self.app(scope, replay, send)

                return await self.app(scope, receive, send)

        return await self.app(scope, receive, send)
