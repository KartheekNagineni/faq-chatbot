import ipaddress
import os
import time
from collections import deque

MINUTE = 60
DAY = 24 * 60 * 60
MAX_VISITORS = 10_000


class RateLimiter:
    """Counts requests per visitor in memory, so counts restart with the server."""

    def __init__(self, per_minute, per_day):
        self.per_minute, self.per_day = per_minute, per_day
        self._hits = {}

    def retry_after(self, visitor):
        """Count one request. Returns 0 if it is allowed, else the seconds to wait."""
        now = time.monotonic()
        # Re-inserting keeps the dict ordered by last use, so the oldest is first.
        hits = self._hits.pop(visitor, deque())
        self._hits[visitor] = hits
        if len(self._hits) > MAX_VISITORS:
            del self._hits[next(iter(self._hits))]

        while hits and hits[0] <= now - DAY:
            hits.popleft()

        if len(hits) >= self.per_day:
            return int(hits[0] + DAY - now) + 1
        if len(hits) >= self.per_minute and hits[-self.per_minute] > now - MINUTE:
            return int(hits[-self.per_minute] + MINUTE - now) + 1

        hits.append(now)
        return 0


def visitor_id(request):
    address = request.client.host if request.client else "unknown"
    # Render puts Cloudflare in front, which sets this header itself. Elsewhere a
    # visitor could send any value, so it is only trusted there.
    if os.getenv("RENDER"):
        address = request.headers.get("cf-connecting-ip", address)
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address
    # One home or phone usually owns a whole IPv6 /64.
    if ip.version == 6:
        return str(ipaddress.ip_network((ip, 64), strict=False))
    return address
